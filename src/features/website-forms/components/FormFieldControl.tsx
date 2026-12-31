"use client";

import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { Combobox } from "@/components/ui/select/Combobox";
import { MultiSelect } from "@/components/ui/select/MultiSelect";
import { Select } from "@/components/ui/select/Select";
import { PhoneNumberField } from "@/components/ui/PhoneNumberField";
import { useShopCopy, type ShopCopyKey } from "@/lib/i18n/useShopCopy";
import type { AnswerProblem, FormField } from "../types";
import { LONG_TEXT_MAX } from "../utils/formAnswers";
import { fpDrop, fpError, fpField, fpFieldWide, fpLabel, fpNote, fpPlainDrop, fpPlainLabel, fpSelect } from "@/styles/formPageChrome";
import {
  wfArea,
  wfCard,
  wfCardMark,
  wfCardName,
  wfCardNote,
  wfCards,
  wfChoiceInput,
  wfDrop,
  wfError,
  wfFile,
  wfFileRemove,
  wfHelp,
  wfInput,
  wfLabel,
  wfPill,
  wfPillBox,
  wfPills,
  wfTick,
  wfTickBox,
} from "@/styles/websiteFormChrome";
import { FormIcon } from "./FormIcon";

export const fieldId = (key: string) => `form-${key}`;
export const megabytes = (bytes: number) => Math.floor(bytes / (1024 * 1024));

/** The sentence under a field for what is wrong with it. */
export function problemKey(field: FormField, problem: AnswerProblem): ShopCopyKey {
  if (problem === "REQUIRED") {
    if (field.type === "FILE") return "forms.error.REQUIRED_FILE";
    if (field.type === "CONSENT") return "forms.error.REQUIRED_CONSENT";
    return field.options ? "forms.error.REQUIRED_CHOICE" : "forms.error.REQUIRED";
  }
  if (problem === "FILE_TYPE") return field.photos ? "forms.error.FILE_TYPE_PHOTO" : "forms.error.FILE_TYPE";
  if (problem === "INVALID") {
    switch (field.type) {
      case "EMAIL":
        return "forms.error.INVALID_EMAIL";
      case "PHONE":
        return "forms.error.INVALID_PHONE";
      case "NUMBER":
        return "forms.error.INVALID_NUMBER";
      case "DATE":
        return "forms.error.INVALID_DATE";
      case "URL":
        return "forms.error.INVALID_URL";
      default:
        return "forms.error.INVALID";
    }
  }
  return `forms.error.${problem}`;
}

/** What the browser may fill in by itself, for the fields everybody has. */
const AUTOCOMPLETE: Record<string, string> = {
  full_name: "name",
  company_name: "organization",
  job_title: "organization-title",
};

/** With `plain`, where the help is not seen: the few words that must be, under the field (an answer nobody would guess). */
const PLAIN_NOTE: Record<string, ShopCopyKey> = { stores_count: "forms.short.noneYet" };

export function fileSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** One question of a website form: its label, help, control and what is wrong with it. */
export function FormFieldControl({
  field,
  value,
  file,
  problem,
  maxFileBytes,
  onAnswer,
  onFile,
  onLeave,
  link,
  compact = false,
  plain = false,
  sayOptional = false,
  halfText = false,
}: {
  field: FormField;
  value: string | string[] | undefined;
  file: File | undefined;
  problem: AnswerProblem | undefined;
  maxFileBytes: number;
  onAnswer: (value: string | string[]) => void;
  onFile: (file: File | null) => void;
  onLeave: () => void;
  /** CONSENT: a link after the sentence (the privacy policy). */
  link?: ReactNode;
  /**
   * The compact form pages (owner, 2026-12-31): every choice is a dropdown (several answers: one with
   * ticks), smaller labels, and each field short enough to share a line, so the admin's "half" is not
   * read; only long texts take the whole line.
   */
  compact?: boolean;
  /**
   * With `compact`: a label and nothing else around the field (owner, 2026-12-31). The help and "(Optional)"
   * are only read out, and what is wrong is said in a word where a word is enough.
   */
  plain?: boolean;
  /** With `plain`: an optional field among the required ones says so under it. */
  sayOptional?: boolean;
  /** With `compact`: a long text beside the question before it, not on a line of its own. */
  halfText?: boolean;
}) {
  const t = useShopCopy();
  const id = fieldId(field.key);
  const text = typeof value === "string" ? value : "";
  const helpId = field.help ? `${id}-help` : null;
  const errorId = problem ? `${id}-error` : null;
  const wide = field.half ? "" : "md:col-span-2";
  // Text staff typed may still be in another language than the page: each keeps its own direction.
  const label = (
    <>
      <bdi>{field.label}</bdi>
      {field.required ? null : <span className={plain ? "sr-only" : "font-normal text-d2-cocoa"}> {t("forms.optional")}</span>}
    </>
  );
  const help = field.help ? (
    <p id={helpId ?? undefined} className={plain ? "sr-only" : wfHelp} dir="auto">
      {field.help}
    </p>
  ) : null;
  const error = problem ? (
    <p id={errorId ?? undefined} className={compact ? fpError : wfError}>
      <FormIcon name="alert" className="size-4.5" />
      <span>
        {plain && problem === "REQUIRED" ? t("forms.short.required") : t(problemKey(field, problem), { size: megabytes(maxFileBytes) })}
      </span>
    </p>
  ) : null;

  // Never in the placeholder: that is too light to carry something people need.
  const noteKey = plain ? (sayOptional && !field.required ? "forms.short.optional" : PLAIN_NOTE[field.key]) : undefined;
  // The label ("(optional)") or staff's help already says it aloud.
  const noteHeard = !field.required || Boolean(field.help);
  const noteId = noteKey && !noteHeard ? `${id}-note` : null;
  const describedBy = [helpId, noteId, errorId].filter(Boolean).join(" ") || undefined;
  const placeholder = field.placeholder ?? undefined;
  const empty = t(plain ? (field.type === "MULTI" ? "forms.short.chooseMany" : "forms.short.choose") : "forms.choose");

  if (field.type === "CONSENT") {
    return (
      <div className={`${wide} text-body-sm`}>
        <div className="flex items-start gap-1">
          <span className={wfTick}>
            <input
              id={id}
              type="checkbox"
              className={wfChoiceInput}
              checked={text === "true"}
              aria-required={field.required || undefined}
              aria-invalid={problem ? true : undefined}
              aria-describedby={describedBy}
              onChange={(event) => onAnswer(event.target.checked ? "true" : "")}
            />
            <span className={wfTickBox} aria-hidden="true">
              <FormIcon name="check" className="size-3.5" strokeWidth={2.4} />
            </span>
          </span>
          <div className="py-2.75">
            <label htmlFor={id} className="cursor-pointer">
              {label}
            </label>{" "}
            {link}
          </div>
        </div>
        {help}
        {error}
      </div>
    );
  }

  const choice = field.type === "CARDS" || field.type === "PILLS" || field.type === "MULTI";
  if (choice && !compact) {
    const many = field.type === "MULTI";
    const chosen = Array.isArray(value) ? value : text ? [text] : [];
    return (
      <fieldset
        role={many ? undefined : "radiogroup"}
        aria-required={!many && field.required ? true : undefined}
        aria-invalid={!many && problem ? true : undefined}
        aria-describedby={describedBy}
        className={`m-0 min-w-0 border-0 p-0 ${wide}`}
      >
        <legend className={wfLabel}>{label}</legend>
        {help}
        <div className={field.type === "CARDS" ? wfCards : wfPills}>
          {field.options?.map((option, index) => {
            const input = (
              <input
                id={index === 0 ? id : `${id}-${option.value}`}
                type={many ? "checkbox" : "radio"}
                name={id}
                value={option.value}
                className={wfChoiceInput}
                checked={chosen.includes(option.value)}
                onChange={(event) =>
                  onAnswer(
                    many
                      ? event.target.checked
                        ? [...chosen, option.value]
                        : chosen.filter((item) => item !== option.value)
                      : option.value,
                  )
                }
              />
            );
            return field.type === "CARDS" ? (
              <label key={option.value} className={wfCard}>
                {input}
                {option.icon ? <FormIcon name={option.icon} className="size-6 text-copper md:size-7" /> : <span aria-hidden="true" />}
                <span className="min-w-0">
                  <span className={wfCardName} dir="auto">
                    {option.label}
                  </span>
                  {option.note ? (
                    <span className={wfCardNote} dir="auto">
                      {option.note}
                    </span>
                  ) : null}
                </span>
                <span className={wfCardMark} aria-hidden="true">
                  <FormIcon name="check" className="size-3.5" strokeWidth={2.4} />
                </span>
              </label>
            ) : (
              <label key={option.value} className={wfPill}>
                {input}
                {many ? (
                  <span className={wfPillBox} aria-hidden="true">
                    <FormIcon name="check" className="size-3" strokeWidth={2.4} />
                  </span>
                ) : null}
                <bdi>{option.label}</bdi>
              </label>
            );
          })}
        </div>
        {error}
      </fieldset>
    );
  }

  let control: ReactNode;
  if (field.type === "MULTI") {
    control = (
      <MultiSelect
        label={field.label}
        externalLabelId={`${id}-label`}
        buttonId={id}
        triggerClassName={fpSelect}
        values={Array.isArray(value) ? value : []}
        options={(field.options ?? []).map(({ value: option, label: name }) => ({ value: option, label: name }))}
        placeholder={placeholder ?? empty}
        onChange={onAnswer}
        invalid={Boolean(problem)}
        required={field.required}
        describedBy={describedBy}
      />
    );
  } else if (field.type === "SELECT" || choice) {
    control = (
      <Select
        label={field.label}
        labelHidden
        externalLabelId={`${id}-label`}
        buttonId={id}
        value={text}
        triggerClassName={compact ? fpSelect : undefined}
        options={(field.options ?? []).map(({ value: option, label: name, note, icon }) => ({
          value: option,
          label: name,
          note: note ?? undefined,
          leading: icon ? <FormIcon name={icon} className="size-5 text-copper" /> : undefined,
        }))}
        placeholder={placeholder ?? empty}
        onChange={onAnswer}
        invalid={Boolean(problem)}
        required={field.required}
        describedBy={describedBy}
      />
    );
  } else if (field.type === "COUNTRY") {
    control = (
      <Combobox
        label={field.label}
        labelHidden
        externalLabelId={`${id}-label`}
        buttonId={id}
        value={text}
        options={(field.options ?? []).map(({ value: option, label: name }) => ({
          value: option,
          label: name,
          keywords: [option],
        }))}
        placeholder={placeholder ?? empty}
        searchPlaceholder={t("phone.search")}
        noMatch={t("phone.noMatch")}
        triggerClassName={compact ? fpSelect : undefined}
        required={field.required}
        onChange={onAnswer}
        invalid={Boolean(problem)}
        describedBy={describedBy}
      />
    );
  } else if (field.type === "PHONE") {
    // On the page with large fields this one draws its own error: the number box points at it. In the
    // compact form it stands on the shared line, level with the field beside it.
    const phone = (
      <PhoneNumberField
        id={id}
        label={field.label}
        renderLabel={false}
        value={text}
        onChange={onAnswer}
        onBlur={onLeave}
        required={field.required}
        describedBy={helpId ?? undefined}
        error={problem && !compact ? t(problemKey(field, problem)) : undefined}
        errorId={compact ? (errorId ?? undefined) : undefined}
      />
    );
    if (compact)
      return (
        <div className={fpField}>
          <div className="self-end">
            <label htmlFor={id} className={plain ? fpPlainLabel : fpLabel}>
              {label}
            </label>
            {help}
          </div>
          {phone}
          {error}
        </div>
      );
    return (
      <div className={wide}>
        <label htmlFor={id} className={wfLabel}>
          {label}
        </label>
        {help}
        {phone}
      </div>
    );
  } else if (field.type === "FILE") {
    control = (
      <FileControl
        id={id}
        field={field}
        file={file}
        invalid={Boolean(problem)}
        describedBy={describedBy}
        maxFileBytes={maxFileBytes}
        onFile={onFile}
        compact={compact}
        plain={plain}
      />
    );
  } else {
    const shared = {
      id,
      className: field.type === "LONG_TEXT" ? wfArea : wfInput,
      value: text,
      placeholder,
      "aria-required": field.required || undefined,
      "aria-invalid": problem ? true : undefined,
      "aria-describedby": describedBy,
      onBlur: onLeave,
    };
    const latin = field.type === "EMAIL" || field.type === "URL";
    control =
      field.type === "LONG_TEXT" ? (
        <>
          <textarea {...shared} dir="auto" rows={2} onChange={(event) => onAnswer(event.target.value)} />
          {text.length > LONG_TEXT_MAX * 0.8 ? (
            <span className="mt-1.5 block text-label text-d2-cocoa">
              {t("forms.characters", { count: text.length, max: LONG_TEXT_MAX })}
            </span>
          ) : null}
        </>
      ) : (
        <input
          {...shared}
          type={field.type === "EMAIL" ? "email" : field.type === "DATE" ? "date" : "text"}
          inputMode={field.type === "NUMBER" ? "numeric" : field.type === "URL" ? "url" : undefined}
          // An address reads left to right in every language; it still starts where the page starts.
          dir={latin ? "ltr" : undefined}
          className={`${wfInput} ${latin ? "rtl:text-end" : ""}`}
          autoComplete={field.type === "EMAIL" ? "email" : (AUTOCOMPLETE[field.key] ?? "off")}
          autoCapitalize={latin ? "none" : undefined}
          spellCheck={latin ? false : undefined}
          onChange={(event) => onAnswer(event.target.value)}
        />
      );
  }
  if (compact)
    return (
      <div className={field.type === "LONG_TEXT" && !halfText ? fpFieldWide : fpField}>
        <div className="self-end">
          <label id={`${id}-label`} htmlFor={id} className={plain ? fpPlainLabel : fpLabel}>
            {label}
          </label>
          {help}
        </div>
        <div className="min-w-0">{control}</div>
        {noteKey ? (
          // On one line with "Required", so the note stays where it is when that appears.
          <div className="flex flex-wrap gap-x-3">
            <p id={noteId ?? undefined} aria-hidden={noteHeard || undefined} className={`mt-1 ${fpNote}`}>
              {t(noteKey)}
            </p>
            {error}
          </div>
        ) : (
          error
        )}
      </div>
    );
  return (
    <div className={`min-w-0 ${wide}`}>
      <label id={`${id}-label`} htmlFor={id} className={wfLabel}>
        {label}
      </label>
      {help}
      {control}
      {error}
    </div>
  );
}

function FileControl({
  id,
  field,
  file,
  invalid,
  describedBy,
  maxFileBytes,
  onFile,
  compact,
  plain,
}: {
  id: string;
  field: FormField;
  file: File | undefined;
  invalid: boolean;
  describedBy: string | undefined;
  maxFileBytes: number;
  onFile: (file: File | null) => void;
  compact: boolean;
  plain: boolean;
}) {
  const t = useShopCopy();
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  if (file) {
    return (
      <div className={`${wfFile} bg-white ${plain ? "min-h-18.5 border-[var(--sa-border-input)]!" : ""}`}>
        <FormIcon name="file" className="size-7 text-copper" />
        <span className="min-w-0">
          <bdi className={`block truncate ${plain ? "" : "font-medium"} ${compact ? "text-body-sm" : "text-body"}`} title={file.name}>
            {file.name}
          </bdi>
          <bdi className="text-label text-d2-cocoa" dir="ltr">
            {fileSize(file.size)}
          </bdi>
        </span>
        <button
          id={id}
          type="button"
          className={wfFileRemove}
          aria-label={t("forms.file.remove", { file: file.name })}
          onClick={() => {
            onFile(null);
            // The box to choose another one takes this button's place.
            requestAnimationFrame(() => document.getElementById(id)?.focus());
          }}
        >
          <FormIcon name="close" />
        </button>
      </div>
    );
  }
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) onFile(dropped);
  };
  return (
    <div
      className={`${compact ? fpDrop : wfDrop} ${plain ? fpPlainDrop : ""} ${invalid ? (plain ? "border-[var(--sa-action-danger)]!" : "border-[var(--sa-action-danger)]") : ""}`}
      data-over={over || undefined}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      <input
        ref={input}
        id={id}
        type="file"
        accept={field.photos ? ".pdf,.doc,.docx,.jpg,.jpeg,.png" : ".pdf,.doc,.docx"}
        className={wfChoiceInput}
        aria-required={field.required || undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={[`${id}-kinds`, describedBy].filter(Boolean).join(" ")}
        onChange={(event) => {
          const chosen = event.target.files?.[0];
          // The same file can be chosen again after it was refused.
          event.target.value = "";
          if (chosen) onFile(chosen);
        }}
      />
      <FormIcon name="upload" className="size-7 text-copper" />
      <span>
        <span className={`block leading-[1.4] ${compact ? "text-body-sm" : "text-body"}`}>
          <span className="font-medium text-copper underline underline-offset-3">{t("forms.file.choose")}</span>
          {plain ? null : <span className="hidden md:[@media(hover:hover)]:inline"> {t("forms.file.orDrop")}</span>}
        </span>
        <span id={`${id}-kinds`} className="mt-0.5 block text-label text-d2-cocoa">
          {t(
            plain
              ? field.photos
                ? "forms.short.kindsPhoto"
                : "forms.short.kinds"
              : field.photos
                ? "forms.file.kindsPhoto"
                : "forms.file.kinds",
            { size: megabytes(maxFileBytes) },
          )}
        </span>
      </span>
    </div>
  );
}
