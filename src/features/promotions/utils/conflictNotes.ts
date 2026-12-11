import { formatMoney } from "@/lib/format/money";
import type { MessageKey, Translator } from "@/lib/i18n/messages";
import { pageTranslator } from "@/lib/i18n/pageTranslator";

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function amount(value: unknown): number | null {
  const raw = typeof value === "number" ? value : Number(text(value) ?? NaN);
  return Number.isFinite(raw) ? raw : null;
}

/**
 * The offer that was used instead of a code, and what each saves on this bag (contract C4):
 * on a rejected quote row and on a refused code's error. All optional: older servers send none.
 */
export type BetterOfferFacts = {
  code?: unknown;
  winnerCode?: unknown;
  winnerLabel?: unknown;
  winnerSaving?: unknown;
  offerSaving?: unknown;
};

/**
 * "ATC20 wasn't applied: Buy 3 Get 15% Off saves you more (SAR 146.00 vs SAR 120.00)."
 * Null unless the server sent the code, the winner and both savings (gaps 13, 15, 23, 41, 46).
 */
export function betterOfferMessage(
  facts: BetterOfferFacts | null | undefined,
  currency: string | null,
  t: Translator = pageTranslator(),
): string | null {
  if (!facts) return null;
  const code = text(facts.code);
  const winner = text(facts.winnerLabel) ?? text(facts.winnerCode);
  const winnerSaving = amount(facts.winnerSaving);
  const offerSaving = amount(facts.offerSaving);
  if (!code || !winner || winnerSaving == null || offerSaving == null) return null;
  // The bigger saving wins (QA-81); on an equal saving the list order picked it, so "saves you
  // more" would not be true (QA-82: "saves you more (⃃59.88 vs ⃃59.88)").
  const key: MessageKey =
    winnerSaving > offerSaving ? "promotions.conflict.betterOffer" : "promotions.conflict.usedInstead";
  return t(key, {
    code,
    winner,
    winnerSaving: formatMoney(winnerSaving, currency),
    offerSaving: formatMoney(offerSaving, currency),
  });
}
