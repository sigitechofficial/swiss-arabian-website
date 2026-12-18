import { englishTranslator, type MessageKey } from "@/lib/i18n/messages";
import { wordingText, type Wording } from "@/lib/i18n/wording";

/** A view model's words as an English page shows them (tests read labels in English). */
export function inEnglish(value: Wording | MessageKey | null | undefined): string | null | undefined {
  if (value == null) return value;
  return typeof value === "string" ? englishTranslator(value) : wordingText(englishTranslator, value);
}
