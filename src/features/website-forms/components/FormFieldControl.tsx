"use client";

import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { Combobox } from "@/components/ui/select/Combobox";
import { MultiSelect } from "@/components/ui/select/MultiSelect";
import { Select } from "@/components/ui/select/Select";
import { PhoneNumberField } from "@/components/ui/PhoneNumberField";
import { useShopCopy, type ShopCopyKey } from "@/lib/i18n/useShopCopy";
import type { AnswerProblem, FormField } from "../types";
import { LONG_TEXT_MAX } from "../utils/formAnswers";
import {
  fpArea,
  fpCover,
  fpDrop,
  fpDropWrong,
  fpError,
  fpField,
  fpFieldWide,
  fpFile,
  fpFileRemove,
  fpInput,
  fpLabel,
  fpNote,
  fpSelect,
  fpTick,
  fpTickBox,
} from "@/styles/formPageChrome";
import { FormIcon } from "./FormIcon";

export const fieldId = (key: string) => `form-${key}`;
const megabytes = (bytes: number) => Math.floor(bytes / (1024 * 1024));

/** What stands under a field when something is wrong with it: a word where a word is enough. */
function problemKey(field: FormField, problem: AnswerProblem): ShopCopyKey {
  if (problem === "REQUIRED") return "forms.short.required";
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

/** The help is only read out; these few words are seen, under the field (an answer nobody would guess). */
const NOTE: Record<string, ShopCopyKey> = { stores_count: "forms.short.noneYet" };

function fileSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * One question of a website form: a label, the field and what is wrong with it (owner, 2026-12-31: less
 * text). The help and "(optional)" are only read out; every choice is a dropdown, one of several answers
 * with ticks; each field is short enough to share a line, only a long text takes the whole of it.
 */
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
  /** An optional field among the required ones says so under it. */
  sayOptional?: boolean;
  /** A long text beside the question before it, not on a line of its own. */
  halfText?: boolean;
}) {
  const t = useShopCopy();
  const id = fieldId(field.key);
  const text = typeof value === "string" ? value : "";
  const helpId = field.help ? `${id}-help` : null;
  const errorId = problem ? `${id}-error` : null;
  // Text staff typed may still be in another language than the page: each keeps its own direction.
  const label = (
    <>
      <bdi>{field.label}</bdi>
      {field.required ? null : <span className="sr-only"> {t("forms.optional")}</span>}
    </>
  );
  const help = field.help ? (
    <p id={helpId ?? undefined} className="sr-only" dir="auto">
      {field.help}
    </p>
  ) : null;
  const error = problem ? (
    <p id={errorId ?? undefined} className={fpError}>
      <FormIcon name="alert" className="size-4.5" />
      <span>{t(problemKey(field, problem), { size: megabytes(maxFileBytes) })}</span>
    </p>
  ) : null;

  // Never in the placeholder: that is too light to carry something people need.
  const noteKey = sayOptional && !field.required ? "forms.short.optional" : NOTE[field.key];
  // The label ("(optional)") or staff's help already says it aloud.
  const noteHeard = !field.required || Boolean(field.help);
  const noteId = noteKey && !noteHeard ? `${id}-note` : null;
  const describedBy = [helpId, noteId, errorId].filter(Boolean).join(" ") || undefined;
  const placeholder = field.placeholder ?? undefined;
  const empty = t(field.type === "MULTI" ? "forms.short.chooseMany" : "forms.short.choose");

  if (field.type === "CONSENT") {
    return (
      <div className="text-body-sm">
        <div className="flex items-start gap-1">
          <span className={fpTick}>
            <input
              id={id}
              type="checkbox"
              className={fpCover}
              checked={text === "true"}
              aria-required={field.required || undefined}
              aria-invalid={problem ? true : undefined}
              aria-describedby={describedBy}
              onChange={(event) => onAnswer(event.target.checked ? "true" : "")}
            />
            <span className={fpTickBox} aria-hidden="true">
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
  } else if (field.type === "SELECT" || field.type === "CARDS" || field.type === "PILLS") {
    control = (
      <Select
        label={field.label}
        labelHidden
        externalLabelId={`${id}-label`}
        buttonId={id}
        value={text}
        triggerClassName={fpSelect}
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
        triggerClassName={fpSelect}
        required={field.required}
        onChange={onAnswer}
        invalid={Boolean(problem)}
        describedBy={describedBy}
      />
    );
  } else if (field.type === "PHONE") {
    return (
      <div className={fpField}>
        <div className="self-end">
          <label htmlFor={id} className={fpLabel}>
            {label}
          </label>
          {help}
        </div>
        <div className="min-w-0">
          <PhoneNumberField
            id={id}
            label={field.label}
            renderLabel={false}
            value={text}
            onChange={onAnswer}
            onBlur={onLeave}
            required={field.required}
            describedBy={helpId ?? undefined}
            errorId={errorId ?? undefined}
          />
          {error}
        </div>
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
      />
    );
  } else {
    const shared = {
      id,
      className: field.type === "LONG_TEXT" ? fpArea : fpInput,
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
          data-empty={field.type === "DATE" && !shared.value ? "" : undefined}
          inputMode={field.type === "NUMBER" ? "numeric" : field.type === "URL" ? "url" : undefined}
          // An address reads left to right in every language; it still starts where the page starts.
          dir={latin ? "ltr" : undefined}
          className={`${fpInput} ${latin ? "rtl:text-end" : ""}`}
          autoComplete={field.type === "EMAIL" ? "email" : (AUTOCOMPLETE[field.key] ?? "off")}
          autoCapitalize={latin ? "none" : undefined}
          spellCheck={latin ? false : undefined}
          onChange={(event) => onAnswer(event.target.value)}
        />
      );
  }
  return (
    <div className={field.type === "LONG_TEXT" && !halfText ? fpFieldWide : fpField}>
      <div className="self-end">
        <label id={`${id}-label`} htmlFor={id} className={fpLabel}>
          {label}
        </label>
        {help}
      </div>
      <div className="min-w-0">
        {control}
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
}: {
  id: string;
  field: FormField;
  file: File | undefined;
  invalid: boolean;
  describedBy: string | undefined;
  maxFileBytes: number;
  onFile: (file: File | null) => void;
}) {
  const t = useShopCopy();
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  if (file) {
    return (
      <div className={fpFile}>
        <FormIcon name="file" className="size-7 text-copper" />
        <span className="min-w-0">
          <bdi className={"block truncate text-body-sm"} title={file.name}>
            {file.name}
          </bdi>
          <bdi className="text-label text-d2-cocoa" dir="ltr">
            {fileSize(file.size)}
          </bdi>
        </span>
        <button
          id={id}
          type="button"
          className={fpFileRemove}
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
      className={invalid ? fpDropWrong : fpDrop}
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
        className={fpCover}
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
        <span className={"block text-body-sm leading-[1.4]"}>
          <span className="font-medium text-copper underline underline-offset-3">{t("forms.file.choose")}</span>
        </span>
        <span id={`${id}-kinds`} className="mt-0.5 block text-label text-d2-cocoa">
          {t(field.photos ? "forms.short.kindsPhoto" : "forms.short.kinds", { size: megabytes(maxFileBytes) })}
        </span>
      </span>
    </div>
  );
}
