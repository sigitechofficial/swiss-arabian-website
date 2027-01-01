import type { MessageKey, Translator } from "@/lib/i18n/messages";

/**
 * A field the shopper still has to fix: its form name and what to do about it. `text` is a message
 * the field wrote itself, already in the page's language (the phone field names the country and
 * gives an example); else `key` says it, with the field's own name where the message has a place for it.
 */
export type FieldProblem = { name: string; key: MessageKey; text?: string };

/** The problem in words, and whether those words already say which field they are about. */
export type FieldProblemText = { text: string; namesField: boolean };

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function isControl(element: Element): element is Control {
  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLSelectElement ||
    element instanceof HTMLTextAreaElement
  );
}

/** What to say when one of the checkout's own fields is empty. */
const MISSING: Readonly<Record<string, MessageKey>> = {
  email: "formError.emailEnter",
  delName: "formError.fullNameEnter",
  delPhone: "formError.phoneRequired",
  delCountry: "formError.countryRequired",
  delAddr1: "formError.addressRequired",
  delCity: "formError.cityRequired",
  billName: "formError.fullNameEnter",
  billAddr1: "formError.addressRequired",
  billCity: "formError.cityRequired",
};

/** Messages that don't say which field they are about (the summary adds the field's name). */
const UNNAMED: Partial<Record<MessageKey, true>> = {
  "formError.required": true,
  "formError.choose": true,
  "formError.tick": true,
  "formError.date": true,
};

/** The market's checkout questions: a whole sentence as label, so it can't be put inside a message. */
const isQuestion = (name: string) => name.startsWith("question-");

/** A street that is too short: the browser says so only of one that was typed, not of one filled in. */
function shortStreet(control: Control): boolean {
  if (!(control instanceof HTMLInputElement) || (control.name !== "delAddr1" && control.name !== "billAddr1")) return false;
  const length = control.value.trim().length;
  return length > 0 && length < control.minLength;
}

/** What is wrong with a control, in the page's language (not the browser's, UAE-G883). */
export function problemKey(control: Control): MessageKey {
  const { validity, name } = control;
  // Before valueMissing: a half-typed date is also "missing" to the browser.
  if (validity.badInput && control.type === "date") return "formError.date";
  if (validity.valueMissing) {
    if (control.type === "checkbox") return "formError.tick";
    if (control.type === "radio") return "formError.choose";
    if (isQuestion(name)) return control instanceof HTMLSelectElement ? "formError.choose" : "formError.required";
    return MISSING[name] ?? "formError.requiredNamed";
  }
  if (validity.typeMismatch && control.type === "email") return "formError.emailInvalidAddress";
  if ((validity.tooShort || shortStreet(control)) && (name === "delAddr1" || name === "billAddr1")) return "formError.addressTooShort";
  return "formError.invalidNamed";
}

/**
 * A problem as the shopper reads it. `hasOwn`: whether the page's language has its own text for a
 * message; one that is still English is not used around a translated field name.
 */
export function problemText(
  form: HTMLFormElement,
  problem: FieldProblem,
  t: Translator,
  hasOwn: (key: MessageKey) => boolean,
): FieldProblemText {
  if (problem.text) return { text: problem.text, namesField: true };
  if (problem.key === "formError.requiredNamed" || problem.key === "formError.invalidNamed") {
    if (!hasOwn(problem.key)) {
      // An empty dropdown shows its own prompt in the page's language ("Select emirate").
      const control = problem.key === "formError.requiredNamed" ? fieldControl(form, problem.name) : null;
      const prompt = control?.getAttribute("role") === "combobox" ? control.textContent?.trim() : "";
      return prompt ? { text: prompt, namesField: true } : { text: t("formError.required"), namesField: false };
    }
    const field = fieldLabel(form, problem.name);
    // A code with a fixed shape (a postcode, a short address) shows its example again.
    const control = fieldControl(form, problem.name);
    const example = control instanceof HTMLInputElement && control.pattern ? control.placeholder : "";
    if (problem.key === "formError.invalidNamed" && example && hasOwn("formError.invalidExample")) {
      return { text: t("formError.invalidExample", { field, example }), namesField: true };
    }
    return { text: t(problem.key, { field }), namesField: true };
  }
  if (problem.key === "formError.addressTooShort" && !hasOwn(problem.key)) {
    return { text: t("formError.addressRequired"), namesField: true };
  }
  return { text: t(problem.key), namesField: !UNNAMED[problem.key] };
}

/**
 * Every field of `form` that does not pass the browser's own checks (required, type, length,
 * pattern), once per name, in the form's order. The page shows them as text under each field and in
 * a summary, never only as the browser's bubble (UAE-G883).
 */
export function formFieldProblems(form: HTMLFormElement): FieldProblem[] {
  const out: FieldProblem[] = [];
  const seen = new Set<string>();
  for (const element of Array.from(form.elements)) {
    if (!isControl(element) || !element.name || !element.willValidate) continue;
    if ((element.validity.valid && !shortStreet(element)) || seen.has(element.name)) continue;
    seen.add(element.name);
    // A message the field wrote itself says it best (e.g. the phone number's country and example).
    const own = element.validity.customError ? element.validationMessage : "";
    out.push({ name: element.name, key: problemKey(element), ...(own ? { text: own } : {}) });
  }
  return out;
}

/** The delivery fields' problems in words, by form name: for a saved address that opens to be corrected. */
export function deliveryFieldMessages(
  form: HTMLFormElement,
  t: Translator,
  hasOwn: (key: MessageKey) => boolean,
): Array<{ name: string } & FieldProblemText> {
  return formFieldProblems(form)
    .filter(({ name }) => name.startsWith("del"))
    .map((problem) => ({ name: problem.name, ...problemText(form, problem, t, hasOwn) }));
}

/**
 * The control a shopper uses for a field: for the site's Select, its visible button (the native
 * select beside it only carries the value for the form and autofill).
 */
export function fieldControl(form: HTMLFormElement, name: string): HTMLElement | null {
  const found = form.elements.namedItem(name);
  const node = found instanceof RadioNodeList ? found[0] : found;
  if (!(node instanceof HTMLElement)) return null;
  if (node instanceof HTMLSelectElement && node.getAttribute("aria-hidden") === "true") {
    return node.parentElement?.querySelector<HTMLElement>('[role="combobox"]') ?? node;
  }
  return node;
}

/**
 * A field's name as the shopper reads it, for the summary: its own name (aria-label), else its
 * label's text, else the text that names its dropdown. The "Optional" note and error text are left out.
 */
export function fieldLabel(form: HTMLFormElement, name: string): string {
  const control = fieldControl(form, name);
  if (!control) return name;
  const own = control.getAttribute("aria-label")?.trim();
  if (own) return own;
  const labelledBy = control.getAttribute("aria-labelledby");
  if (labelledBy) {
    const text = labelledBy
      .split(" ")
      .map((id) => form.ownerDocument.getElementById(id)?.textContent?.trim() ?? "")
      .join(" ")
      .trim();
    if (text) return text;
  }
  const label = control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement
    ? control.labels?.[0]
    : null;
  const first = label?.querySelector(":scope > span") ?? label;
  const text = first?.childNodes.length
    ? Array.from(first.childNodes)
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent ?? "")
        .join(" ")
        .trim()
    : "";
  return text || name;
}
