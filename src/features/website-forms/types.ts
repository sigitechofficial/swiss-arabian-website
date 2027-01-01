/** The forms with a page, a name and words of their own; staff make the others (admin → Website → Forms). */
export const BUILT_IN_FORM_KEYS = ["join-our-team", "sales-partner", "contact"] as const;
export type BuiltInFormKey = (typeof BUILT_IN_FORM_KEYS)[number];

export type FormFieldType =
  | "TEXT"
  | "LONG_TEXT"
  | "EMAIL"
  | "PHONE"
  | "NUMBER"
  | "DATE"
  | "TIME"
  | "RATING"
  | "SCORE"
  | "CARDS"
  | "PILLS"
  | "SELECT"
  | "MULTI"
  | "COUNTRY"
  | "URL"
  | "FILE"
  | "CONSENT"
  | "MARKETING";

export type FormOption = {
  value: string;
  label: string;
  note: string | null;
  icon: string | null;
  /** COUNTRY: other words that find it (code, nationality words such as "Emirati", short forms). */
  keywords?: string[];
  /** COUNTRY: suggested at the top (the market's own country). */
  pinned?: boolean;
};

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
  /** Left out by an older server: one file, of the form's size, no "Other", any number. */
  maxFiles?: number;
  maxFileBytes?: number;
  other?: boolean;
  min?: number | null;
  max?: number | null;
  options: FormOption[] | null;
  /** Asked only when another field has one of these answers ("*": any answer). */
  showWhen: { field: string; in: string[] } | null;
};

export type FormSection = { key: string; title: string; intro: string | null; fields: FormField[] };

/** When it can be sent. The page is cached, so the browser says "not yet" or "closed" itself. */
export type FormAvailability = {
  opensAt: string | null;
  closesAt: string | null;
  /** It took as many answers as staff allow. */
  full: boolean;
  soonText: string | null;
  closedText: string | null;
};

export type WebsiteForm = {
  key: string;
  version: number;
  maxFileBytes: number;
  /** All files of one answer together. */
  maxAllFilesBytes?: number;
  /** Null, or left out by an older server: it can always be sent. */
  availability?: FormAvailability | null;
  sections: FormSection[];
  /** Staff's own words; null, or left out by an older server: the website's. */
  words?: { submit: string | null; thanksTitle: string | null; thanksBody: string | null };
};

/** What opens once it was sent. PAGE: go on to it. FILE: a button under the thank-you. */
export type FormNext = { kind: "PAGE" | "FILE"; url: string; label: string | null };
export type SentForm = { reference: string; next?: FormNext | null };

/** Typed answers by field key: text, a list (MULTI), "true" for a ticked CONSENT. Files are apart. */
export type FormAnswers = Record<string, string | string[]>;
export type FormFiles = Record<string, File[]>;

/** What the server may say about an answer; the website checks the same before sending. */
export const ANSWER_PROBLEMS = ["REQUIRED", "INVALID", "TOO_LONG", "TOO_SMALL", "TOO_LARGE", "FILE_TOO_LARGE", "ALL_FILES_TOO_LARGE", "TOO_MANY_FILES", "FILE_TYPE"] as const;
export type AnswerProblem = (typeof ANSWER_PROBLEMS)[number];
export type FormProblems = Record<string, AnswerProblem>;
