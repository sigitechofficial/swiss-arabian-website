/** The forms staff set in the admin (Website → Forms): "Join our team", "Become a sales partner", "Contact us". */
export const WEBSITE_FORM_KEYS = ["join-our-team", "sales-partner", "contact"] as const;
export type WebsiteFormKey = (typeof WEBSITE_FORM_KEYS)[number];

export type FormFieldType =
  | "TEXT"
  | "LONG_TEXT"
  | "EMAIL"
  | "PHONE"
  | "NUMBER"
  | "DATE"
  | "CARDS"
  | "PILLS"
  | "SELECT"
  | "MULTI"
  | "COUNTRY"
  | "URL"
  | "FILE"
  | "CONSENT";

export type FormOption = { value: string; label: string; note: string | null; icon: string | null };

export type FormField = {
  key: string;
  type: FormFieldType;
  label: string;
  help: string | null;
  placeholder: string | null;
  required: boolean;
  /** Set in the admin, not used by the page: there every field but a long text takes half a line. */
  half: boolean;
  /** FILE: photos of a document are accepted next to PDF and Word. */
  photos: boolean;
  options: FormOption[] | null;
  /** Asked only when another field has one of these answers ("*": any answer). */
  showWhen: { field: string; in: string[] } | null;
};

export type FormSection = { key: string; title: string; intro: string | null; fields: FormField[] };

export type WebsiteForm = {
  key: WebsiteFormKey;
  version: number;
  maxFileBytes: number;
  sections: FormSection[];
};

/** Typed answers by field key: text, a list (MULTI), "true" for a ticked CONSENT. Files are apart. */
export type FormAnswers = Record<string, string | string[]>;
export type FormFiles = Record<string, File>;

/** What the server may say about an answer; the website checks the same before sending. */
export const ANSWER_PROBLEMS = ["REQUIRED", "INVALID", "TOO_LONG", "FILE_TOO_LARGE", "FILE_TYPE"] as const;
export type AnswerProblem = (typeof ANSWER_PROBLEMS)[number];
export type FormProblems = Record<string, AnswerProblem>;
