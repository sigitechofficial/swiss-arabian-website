import en from "@/messages/en.json";
import type { MessageKey, Translator } from "./messages";

/**
 * Form (zod) messages are message keys, never sentences: a schema is shared by every brand and
 * language and is built once, so it names the `formError.*` key and the view says it in the page's
 * language (`formErrorText`). Before 2026-12-18 schemas held English and the view looked the English
 * up, so a reworded sentence, or one without a key, reached Arabic and French pages in English.
 */
export type FormErrorKey = Extract<MessageKey, `formError.${string}`>;

/** A zod message: the key of its sentence (a key that does not exist fails the type check). */
export function formError(key: FormErrorKey): FormErrorKey {
  return key;
}

const FORM_ERROR_KEYS: ReadonlySet<string> = new Set(Object.keys(en).filter((key) => key.startsWith("formError.")));

/** True when `message` is a `formError.*` key. */
export function isFormErrorKey(message: string | null | undefined): message is FormErrorKey {
  return typeof message === "string" && FORM_ERROR_KEYS.has(message);
}

/**
 * A form error in the page's language. A message that is not one of our keys (a check zod words
 * itself) reads as the general "Check this field", never as its English.
 */
export function formErrorText(t: Translator, message: string | null | undefined): string | undefined {
  if (!message) return undefined;
  return t(isFormErrorKey(message) ? message : "formError.invalid");
}
