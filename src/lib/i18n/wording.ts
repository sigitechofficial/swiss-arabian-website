import type { MessageKey, MessageValues, Translator } from "./messages";

/**
 * Words a view model hands to its view: our own sentence by its message key (said in the page's
 * language at render), or a sentence the server already wrote for the shopper. A view model never
 * carries our English: before 2026-12-18 loyalty and employee view models did, and the views looked
 * the English up again to translate it.
 */
export type Wording = { key: MessageKey; values?: MessageValues } | { text: string };

export function wordingText(t: Translator, wording: Wording): string {
  return "key" in wording ? t(wording.key, wording.values) : wording.text;
}
