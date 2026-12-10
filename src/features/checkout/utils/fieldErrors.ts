import type { MessageKey } from "@/lib/i18n/messages";

/** A field the shopper still has to fix: its form name and the message key saying what is wrong. */
export type FieldProblem = { name: string; key: MessageKey };

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function isControl(element: Element): element is Control {
  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLSelectElement ||
    element instanceof HTMLTextAreaElement
  );
}

/** What is wrong with a control, in the page's language (not the browser's, UAE-G883). */
export function problemKey(control: Control): MessageKey {
  const validity = control.validity;
  if (validity.valueMissing) {
    return control instanceof HTMLSelectElement || control.type === "radio" || control.type === "checkbox"
      ? "formError.choose"
      : "formError.required";
  }
  if (validity.typeMismatch && control.type === "email") return "formError.email";
  if (validity.tooShort) return "formError.tooShort";
  return "formError.invalid";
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
    if (element.validity.valid || seen.has(element.name)) continue;
    seen.add(element.name);
    out.push({ name: element.name, key: problemKey(element) });
  }
  return out;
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
