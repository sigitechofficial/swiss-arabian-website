import type { AnswerProblem, FormAnswers, FormField, FormFiles, FormProblems, FormSection, WebsiteForm } from "../types";

/** The same limits as the server (website-forms.core.ts), which checks everything again. */
export const TEXT_MAX = 200;
export const LONG_TEXT_MAX = 3000;
const ANY_ANSWER = "*";
/** "Other": its value, and with a question's key where its words are sent (website-forms.core.ts). */
const OTHER_ANSWER = "_other";
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@.]+(\.[^\s@.]+)+$/;

/** Arabic and Persian digits typed on a phone's keyboard become 0-9. */
export function latinDigits(text: string): string {
  return text
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
}

function given(answers: FormAnswers, key: string): string[] {
  const value = answers[key];
  return Array.isArray(value) ? value : value?.trim() ? [value] : [];
}

/** The form with "Other" as a choice like the rest, and the box for its words as a question of its own. */
export function withOtherAnswers(form: WebsiteForm, words: { other: string; which: string }): WebsiteForm {
  if (!form.sections.some((section) => section.fields.some((field) => field.other))) return form;
  const box = (field: FormField): FormField => ({
    key: `${field.key}.${OTHER_ANSWER}`,
    type: "TEXT",
    label: words.which,
    help: null,
    placeholder: null,
    required: true,
    half: false,
    photos: false,
    options: null,
    showWhen: { field: field.key, in: [OTHER_ANSWER] },
  });
  return {
    ...form,
    sections: form.sections.map((section) => ({
      ...section,
      fields: section.fields.flatMap((field) =>
        field.other
          ? [
              {
                ...field,
                options: [...(field.options ?? []), { value: OTHER_ANSWER, label: words.other, note: null, icon: null }],
              },
              box(field),
            ]
          : [field],
      ),
    })),
  };
}

/** Boxes to tick; they stand last, above Send. */
export const isTickBox = (field: FormField): boolean => field.type === "CONSENT" || field.type === "MARKETING";

/** The fields asked now, in order: a condition counts only while the field it looks at is asked too. */
export function askedFields(form: WebsiteForm, answers: FormAnswers): Set<string> {
  const asked = new Set<string>();
  for (const field of form.sections.flatMap((section) => section.fields)) {
    const when = field.showWhen;
    if (when) {
      const parent = asked.has(when.field) ? given(answers, when.field) : [];
      if (!parent.some((value) => when.in.includes(value) || when.in.includes(ANY_ANSWER))) continue;
    }
    asked.add(field.key);
  }
  return asked;
}

/** The parts of the form: each section's questions asked now. Boxes to tick stand last, above Send. */
export function formParts(form: WebsiteForm, asked: ReadonlySet<string>): { parts: FormSection[]; consents: FormField[] } {
  const visible = form.sections.map((section) => ({
    ...section,
    fields: section.fields.filter((field) => asked.has(field.key)),
  }));
  return {
    parts: visible
      .map((section) => ({ ...section, fields: section.fields.filter((field) => !isTickBox(field)) }))
      .filter((section) => section.fields.length > 0),
    consents: visible.flatMap((section) => section.fields.filter(isTickBox)),
  };
}

export function isBlank(field: FormField, answers: FormAnswers, files: FormFiles): boolean {
  return field.type === "FILE" ? !files[field.key]?.length : given(answers, field.key).length === 0;
}

function validWebAddress(value: string): boolean {
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") && !url.username && !url.password;
  } catch {
    return false;
  }
}

function validDay(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const WORD_OR_PDF = /\.(pdf|docx?)$/i;
const WORD_PDF_OR_PHOTO = /\.(pdf|docx?|jpe?g|png)$/i;

/** What can be said about a file before it is sent; the server looks inside it. */
export function fileProblem(field: FormField, file: File, maxBytes: number): AnswerProblem | null {
  if (!(field.photos ? WORD_PDF_OR_PHOTO : WORD_OR_PDF).test(file.name) || file.size === 0) return "FILE_TYPE";
  return file.size > maxBytes ? "FILE_TOO_LARGE" : null;
}

/** What is wrong with choosing these files for a question, besides those it and the others have. */
export function filesProblem(
  form: WebsiteForm,
  field: FormField,
  chosen: readonly File[],
  files: FormFiles,
): AnswerProblem | null {
  const wrong = chosen.map((file) => fileProblem(field, file, field.maxFileBytes ?? form.maxFileBytes)).find(Boolean);
  if (wrong) return wrong;
  if (chosen.length + (files[field.key]?.length ?? 0) > (field.maxFiles ?? 1)) return "TOO_MANY_FILES";
  const all = [...Object.values(files).flat(), ...chosen].reduce((sum, file) => sum + file.size, 0);
  return form.maxAllFilesBytes && all > form.maxAllFilesBytes ? "ALL_FILES_TOO_LARGE" : null;
}

export function answerProblem(
  field: FormField,
  answers: FormAnswers,
  files: FormFiles,
  isValidPhone: (e164: string) => boolean,
): AnswerProblem | null {
  if (isBlank(field, answers, files)) return field.required ? "REQUIRED" : null;
  if (field.type === "FILE" || field.type === "MULTI") return null;
  const value = String(answers[field.key]).trim();
  if (value.length > (field.type === "LONG_TEXT" ? LONG_TEXT_MAX : TEXT_MAX)) return "TOO_LONG";
  switch (field.type) {
    case "EMAIL":
      return EMAIL.test(value) ? null : "INVALID";
    case "PHONE":
      return isValidPhone(value) ? null : "INVALID";
    case "NUMBER": {
      const number = latinDigits(value);
      if (!/^\d{1,12}(\.\d{1,2})?$/.test(number)) return "INVALID";
      if (field.min != null && Number(number) < field.min) return "TOO_SMALL";
      return field.max != null && Number(number) > field.max ? "TOO_LARGE" : null;
    }
    case "TIME":
      return /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? null : "INVALID";
    case "DATE":
      return validDay(value) ? null : "INVALID";
    case "URL":
      return validWebAddress(value) ? null : "INVALID";
    default:
      return null;
  }
}

/** The problems of these fields, by field key ({} when all are fine). */
export function problemsOf(
  fields: readonly FormField[],
  answers: FormAnswers,
  files: FormFiles,
  isValidPhone: (e164: string) => boolean,
): FormProblems {
  const problems: FormProblems = {};
  for (const field of fields) {
    const problem = answerProblem(field, answers, files, isValidPhone);
    if (problem) problems[field.key] = problem;
  }
  return problems;
}

/** What is sent: only the questions asked, tidied. */
export function answersToSend(form: WebsiteForm, answers: FormAnswers): FormAnswers {
  const asked = askedFields(form, answers);
  const out: FormAnswers = {};
  for (const field of form.sections.flatMap((section) => section.fields)) {
    if (!asked.has(field.key) || field.type === "FILE" || given(answers, field.key).length === 0) continue;
    const value = answers[field.key];
    out[field.key] = Array.isArray(value) ? value : field.type === "NUMBER" ? latinDigits(value.trim()) : value.trim();
  }
  return out;
}

// ---------------------------------------------------------------- answers kept in this tab

export type FormDraft = { answers: FormAnswers; hadFiles: boolean };

const draftKey = (form: WebsiteForm) => `website-form:${form.key}`;

export function saveDraft(form: WebsiteForm, draft: FormDraft): void {
  try {
    sessionStorage.setItem(draftKey(form), JSON.stringify(draft));
  } catch {
    // Private mode or full storage: the form works without it.
  }
}

export function clearDraft(form: WebsiteForm): void {
  try {
    sessionStorage.removeItem(draftKey(form));
  } catch {
    // As above.
  }
}

/** Earlier answers of this tab, also after staff changed the form: only those that still fit it. */
export function readDraft(form: WebsiteForm): FormDraft | null {
  try {
    const raw = JSON.parse(sessionStorage.getItem(draftKey(form)) ?? "null") as Partial<FormDraft> | null;
    if (!raw || !raw.answers || typeof raw.answers !== "object") return null;
    const answers: FormAnswers = {};
    for (const field of form.sections.flatMap((section) => section.fields)) {
      const value = raw.answers[field.key];
      const offered = (item: unknown) => !field.options || field.options.some((option) => option.value === item);
      if (field.type === "MULTI") {
        if (Array.isArray(value)) answers[field.key] = value.filter(offered);
      } else if (typeof value === "string" && value && offered(value)) answers[field.key] = value;
    }
    const hadFiles = raw.hadFiles === true;
    return Object.keys(answers).length || hadFiles ? { answers, hadFiles } : null;
  } catch {
    return null;
  }
}
