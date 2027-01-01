"use client";

import { useState, type DragEvent, type ReactNode } from "react";
import { Combobox } from "@/components/ui/select/Combobox";
import { MultiSelect } from "@/components/ui/select/MultiSelect";
import { Select } from "@/components/ui/select/Select";
import { PhoneNumberField } from "@/components/ui/PhoneNumberField";
import { useShopCopy, type ShopCopyKey } from "@/lib/i18n/useShopCopy";
import type { AnswerProblem, FormField } from "../types";
import { isTickBox, LONG_TEXT_MAX } from "../utils/formAnswers";
import { countryQuestionOptions } from "@/features/checkout/utils/checkoutQuestions";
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
  fpScale,
  fpScaleStep,
  fpSelect,
  fpStar,
  fpTick,
  fpTickBox,
} from "@/styles/formPageChrome";
import { useFieldId } from "../formScope";
import { FormIcon } from "./FormIcon";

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
      case "TIME":
        return "forms.error.INVALID_TIME";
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
 * text). The help is only read out; every choice is a dropdown, one of several answers
 * with ticks; each field is short enough to share a line, only a long text takes the whole of it.
 */
export function FormFieldControl({
  field,
  value,
  files,
  problem,
  maxFileBytes,
  maxAllFilesBytes = 0,
  onAnswer,
  onFiles,
  onRemoveFile,
  onLeave,
  link,
  halfText = false,
}: {
  field: FormField;
  value: string | string[] | undefined;
  files: readonly File[] | undefined;
  problem: AnswerProblem | undefined;
  maxFileBytes: number;
  maxAllFilesBytes?: number;
  onAnswer: (value: string | string[]) => void;
  onFiles: (files: File[]) => void;
  onRemoveFile: (file: File) => void;
  onLeave: () => void;
  /** A box to tick: a link after the sentence (the privacy policy). */
  link?: ReactNode;
  /** A long text beside the question before it, not on a line of its own. */
  halfText?: boolean;
}) {
  const t = useShopCopy();
  const id = useFieldId(field.key);
  const text = typeof value === "string" ? value : "";
  const helpId = field.help ? `${id}-help` : null;
  const errorId = problem ? `${id}-error` : null;
  // Text staff typed may still be in another language than the page: each keeps its own direction.
  const label = (
    <>
      <bdi>{field.label}</bdi>
      {field.required ? null : <span className="text-d2-cocoa"> {t("forms.optional")}</span>}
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
      <span>{t(problemKey(field, problem), {
          size: megabytes(maxFileBytes),
          total: megabytes(maxAllFilesBytes),
          count: field.maxFiles ?? 1,
          min: field.min ?? "",
          max: field.max ?? "",
        })}</span>
    </p>
  ) : null;

  // Never in the placeholder: that is too light to carry something people need.
  const noteKey = NOTE[field.key];
  // Staff's help already says it aloud.
  const noteHeard = Boolean(field.help);
  const noteId = noteKey && !noteHeard ? `${id}-note` : null;
  const describedBy = [helpId, noteId, errorId].filter(Boolean).join(" ") || undefined;
  const placeholder = field.placeholder ?? undefined;
  const empty = t(field.type === "MULTI" ? "forms.short.chooseMany" : "forms.short.choose");

  if (isTickBox(field)) {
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
  } else if (field.type === "RATING" || field.type === "SCORE") {
    control = (
      <ScaleControl id={id} field={field} value={text} invalid={Boolean(problem)} describedBy={describedBy} onAnswer={onAnswer} />
    );
  } else if (field.type === "COUNTRY") {
    control = (
      <Combobox
        label={field.label}
        labelHidden
        externalLabelId={`${id}-label`}
        buttonId={id}
        value={text}
        // As checkout's country questions (owner 2027-01-01, Nationality): "Emirati", "UAE" or the code find a
        // country, and the market's own comes first under "Suggested".
        options={countryQuestionOptions(field.options ?? [], {
          suggested: t("checkout.questions.suggestedCountries"),
          all: t("checkout.questions.allCountries"),
        })}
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
        files={files ?? []}
        invalid={Boolean(problem)}
        describedBy={describedBy}
        maxFileBytes={maxFileBytes}
        onFiles={onFiles}
        onRemoveFile={onRemoveFile}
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
          type={field.type === "EMAIL" ? "email" : field.type === "DATE" ? "date" : field.type === "TIME" ? "time" : "text"}
          data-empty={(field.type === "DATE" || field.type === "TIME") && !shared.value ? "" : undefined}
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

/** Stars (1 to 5) or numbers (0 to 10): real radio buttons under what is drawn, so arrows and screen readers work. */
function ScaleControl({
  id,
  field,
  value,
  invalid,
  describedBy,
  onAnswer,
}: {
  id: string;
  field: FormField;
  value: string;
  invalid: boolean;
  describedBy: string | undefined;
  onAnswer: (value: string) => void;
}) {
  const t = useShopCopy();
  const stars = field.type === "RATING";
  const steps = stars ? [1, 2, 3, 4, 5] : Array.from({ length: 11 }, (_, step) => step);
  return (
    <div
      role="radiogroup"
      aria-labelledby={`${id}-label`}
      aria-required={field.required || undefined}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
    >
      <div className={stars ? "-ms-2 flex" : fpScale}>
        {steps.map((step, index) => (
          <span key={step} className={stars ? fpStar : fpScaleStep} data-on={(stars && step <= Number(value)) || undefined}>
            <input
              // The question's name and "one answer missing" lead to the first one.
              id={index ? undefined : id}
              type="radio"
              name={id}
              value={step}
              checked={value === String(step)}
              className={fpCover}
              aria-label={stars ? t("forms.rating.stars", { count: step }) : String(step)}
              onChange={() => onAnswer(String(step))}
            />
            {stars ? <FormIcon name="star" className="size-7" /> : <span aria-hidden="true">{step}</span>}
          </span>
        ))}
      </div>
      {stars ? null : (
        <div className={`mt-1 flex justify-between gap-4 ${fpNote}`}>
          <span>{t("forms.score.low")}</span>
          <span>{t("forms.score.high")}</span>
        </div>
      )}
    </div>
  );
}

function FileControl({
  id,
  field,
  files,
  invalid,
  describedBy,
  maxFileBytes,
  onFiles,
  onRemoveFile,
}: {
  id: string;
  field: FormField;
  files: readonly File[];
  invalid: boolean;
  describedBy: string | undefined;
  maxFileBytes: number;
  onFiles: (files: File[]) => void;
  onRemoveFile: (file: File) => void;
}) {
  const t = useShopCopy();
  const [over, setOver] = useState(false);
  const most = field.maxFiles ?? 1;
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    // One file only: the first, as before a question could take several.
    const dropped = [...event.dataTransfer.files].slice(0, most === 1 ? 1 : undefined);
    if (dropped.length) onFiles(dropped);
  };
  return (
    <div className="grid gap-2">
      {files.map((file, index) => (
        <div key={`${file.name}:${file.lastModified}:${file.size}:${index}`} className={fpFile}>
          <FormIcon name="file" className="size-7 text-copper" />
          <span className="min-w-0">
            <bdi className="block truncate text-body-sm" title={file.name}>
              {file.name}
            </bdi>
            <bdi className="text-label text-d2-cocoa" dir="ltr">
              {fileSize(file.size)}
            </bdi>
          </span>
          <button
            // The box to choose a file has the question's own id while it is there.
            id={files.length >= most && index === 0 ? id : undefined}
            type="button"
            className={fpFileRemove}
            aria-label={t("forms.file.remove", { file: file.name })}
            onClick={() => {
              onRemoveFile(file);
              // The box to choose another one takes this button's place.
              requestAnimationFrame(() => document.getElementById(id)?.focus());
            }}
          >
            <FormIcon name="close" />
          </button>
        </div>
      ))}
      {files.length < most ? (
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
            id={id}
            type="file"
            multiple={most > 1}
            accept={field.photos ? ".pdf,.doc,.docx,.jpg,.jpeg,.png" : ".pdf,.doc,.docx"}
            className={fpCover}
            aria-required={field.required || undefined}
            aria-invalid={invalid || undefined}
            aria-describedby={[`${id}-kinds`, describedBy].filter(Boolean).join(" ")}
            onChange={(event) => {
              const chosen = [...(event.target.files ?? [])];
              // The same file can be chosen again after it was refused.
              event.target.value = "";
              if (chosen.length) onFiles(chosen);
            }}
          />
          <FormIcon name="upload" className="size-7 text-copper" />
          <span>
            <span className="block text-body-sm leading-[1.4]">
              <span className="font-medium text-copper underline underline-offset-3">
                {t(files.length ? "forms.file.chooseMore" : "forms.file.choose")}
              </span>
            </span>
            <span id={`${id}-kinds`} className="mt-0.5 block text-label text-d2-cocoa">
              {t(field.photos ? "forms.short.kindsPhoto" : "forms.short.kinds", { size: megabytes(maxFileBytes) })}
              {most > 1 ? ` · ${t("forms.short.upTo", { count: most })}` : null}
            </span>
          </span>
        </div>
      ) : null}
    </div>
  );
}
