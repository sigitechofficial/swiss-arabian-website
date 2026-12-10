import { formatMoney } from "@/lib/format/money";
import type { MessageKey, Translator } from "@/lib/i18n/messages";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import type { PromotionRejected } from "../types/promotions";

/** Message key: quiet copy when the server sends a conflict without a message. */
export const CONFLICT_FALLBACK: MessageKey = "promotions.conflict.fallback";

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
  // The admin's list order picks the winner (12/38), so it can save less than the offer it
  // beat: never tell the shopper it "saves you more" then.
  const key: MessageKey =
    winnerSaving >= offerSaving ? "promotions.conflict.betterOffer" : "promotions.conflict.usedInstead";
  return t(key, {
    code,
    winner,
    winnerSaving: formatMoney(winnerSaving, currency),
    offerSaving: formatMoney(offerSaving, currency),
  });
}

/** Rejection reasons that mean "another offer was used instead" (contract C4 final). */
const CONFLICT_REASONS = new Set(["PROMOTION_CONFLICT", "INCOMPATIBLE_OFFER", "EXCLUSIVE_OFFER"]);

function isConflict(item: PromotionRejected): boolean {
  return (
    CONFLICT_REASONS.has(String(item.reason ?? "").toUpperCase()) ||
    String(item.errorCode ?? "").toUpperCase() === "PROMOTION_CONFLICT"
  );
}

/**
 * Distinct informational notes. Identical sentences are shown once.
 * - A code another offer beat, with the winner and both savings: "ATC20 wasn't applied: …".
 * - A gift a "Do not combine" offer blocked (no saving of its own): "Free EDGE wasn't added: …".
 * - Any other conflict: the server's sentence, else the quiet fallback.
 * `names` maps an offer's code to its shopper name (the bag's `offers[]`), so automatic offers
 * are named, not shown by their internal code.
 */
export function promotionConflictNotes(
  rejected: PromotionRejected[] | null | undefined,
  t: Translator = pageTranslator(),
  currency: string | null = null,
  names: ReadonlyMap<string, string> = new Map(),
): string[] {
  const notes: string[] = [];
  const seen = new Set<string>();
  for (const item of rejected ?? []) {
    const code = text(item.code);
    const name = (code && names.get(code.toUpperCase())) || code;
    const winner = text(item.winnerLabel) ?? text(item.winnerCode);
    const better = betterOfferMessage({ ...item, code: name }, currency, t);
    const giftBlocked =
      !better && winner && isConflict(item) && amount(item.offerSaving) == null && amount(item.winnerSaving) != null
        ? t("promotions.conflict.giftBlocked", {
            gift: (code && names.get(code.toUpperCase())) || t("promotions.applied.freeGift"),
            winner,
          })
        : null;
    if (!better && !giftBlocked && !isConflict(item)) continue;
    const note = better ?? giftBlocked ?? (safeSentence(item.message) || t(CONFLICT_FALLBACK));
    if (seen.has(note)) continue;
    seen.add(note);
    notes.push(note);
  }
  return notes;
}

/** A server sentence, never a bare reason code ("GIFT_UNAVAILABLE"). */
function safeSentence(message: string | null | undefined): string | null {
  const said = text(message);
  return said && !/^[A-Z0-9_]+$/.test(said) ? said : null;
}
