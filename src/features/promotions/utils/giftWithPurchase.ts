import type { Translator } from "@/lib/i18n/messages";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import {
  readGiftAwards,
  type PromotionGiftAward,
  type PromotionGiftLine,
} from "../types/promotions";

const REMOVED = new Set(["REMOVED", "GIFT_REMOVED"]);
const UNAVAILABLE = new Set(["UNAVAILABLE", "GIFT_UNAVAILABLE"]);
const INELIGIBLE = new Set([
  "INELIGIBLE",
  "NO_LONGER_QUALIFIES",
  "PROMOTION_INELIGIBLE",
  "GIFT_INELIGIBLE",
]);

/**
 * Why an awarded gift is not in the bag: the server's sentence, else the shop's for its status.
 * `giftName`: the out-of-stock gift's name in the shop (tester 2026-12-12: say which gift and what
 * happens next).
 */
export function giftNotice(
  award: PromotionGiftAward,
  t: Translator = pageTranslator(),
  giftName?: string | null,
): string | null {
  const status = award.status?.trim().toUpperCase() ?? "";
  if (REMOVED.has(status)) return award.message?.trim() || t("promotions.gift.removed");
  if (UNAVAILABLE.has(status) && award.unavailableSkus) {
    // Earned but out of stock: it comes back by itself on the next bag read once in stock.
    const name = giftName?.trim();
    return name ? t("promotions.gift.outOfStock", { gift: name }) : t("promotions.gift.outOfStockUnnamed");
  }
  if (UNAVAILABLE.has(status)) return award.message?.trim() || t("promotions.gift.unavailable");
  if (INELIGIBLE.has(status)) return award.message?.trim() || t("promotions.gift.ineligible");
  return null;
}

export function giftErrorMessage(
  code: string | null | undefined,
  fallback?: string | null,
  t: Translator = pageTranslator(),
): string {
  switch (code) {
    case "GIFT_UNAVAILABLE":
      return t("promotions.gift.unavailable");
    case "GIFT_REMOVED":
      return t("promotions.gift.removed");
    case "PROMOTION_INELIGIBLE":
    case "GIFT_INELIGIBLE":
    case "NO_LONGER_QUALIFIES":
      return t("promotions.gift.ineligible");
    default:
      return fallback?.trim() || t("error.gift.update");
  }
}

export function giftAwardCode(award: PromotionGiftAward): string {
  return award.choiceCode?.trim() || award.promotionCode?.trim() || "gift";
}

/** The customer still has to pick. A chosen gift is an awarded line. */
export function awaitingGiftChoice(award: PromotionGiftAward): boolean {
  if (giftNotice(award)) return false;
  const choice =
    award.selectionMode === "CUSTOMER_CHOICE" || award.type.includes("CUSTOMER_CHOICE");
  return choice && award.giftItems.length === 0 && award.choices.length > 0;
}

/**
 * The bag has a free gift still to choose. Its offer's goal is then met, so the bag's offer goals leave it
 * out and only the gift prompt asks for it (`compactProgressView`'s `giftToChoose`).
 */
export function hasGiftToChoose(snapshot: unknown): boolean {
  return readGiftAwards(snapshot).some(awaitingGiftChoice);
}

export function isCustomerChoice(award: PromotionGiftAward): boolean {
  return awaitingGiftChoice(award);
}

/** On the bag page's address: open the gift choices (checkout's "Change gift"). */
export const CHANGE_GIFT_HASH = "#change-gift";

export function canChangeGift(award: PromotionGiftAward): boolean {
  return (
    award.selectionMode === "CUSTOMER_CHOICE" &&
    award.giftItems.length > 0 &&
    award.choices.length > 0
  );
}

const SEEN_KEY = "sa-gift-reveal-seen";

export function readGiftRevealSeen(): Set<string> {
  if (typeof sessionStorage === "undefined") return new Set();
  try {
    const raw = sessionStorage.getItem(SEEN_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : []);
  } catch {
    return new Set();
  }
}

export function writeGiftRevealSeen(seen: Set<string>): void {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen]));
}

/**
 * Opens the gift modal the first time a choice becomes available on the cart
 * or in the open bag. A refresh in the same tab does not play it again.
 * Losing the offer clears that memory so the next qualification can.
 */
export function nextGiftReveal(input: {
  awaitingCodes: string[];
  awardedCodes: string[];
  seen: Set<string>;
  surfaceVisible: boolean;
  alreadyOpen: boolean;
}): { openCode: string | null } {
  for (const code of [...input.seen]) {
    if (!input.awaitingCodes.includes(code) && !input.awardedCodes.includes(code)) {
      input.seen.delete(code);
    }
  }
  if (input.alreadyOpen || !input.surfaceVisible) return { openCode: null };
  const fresh = input.awaitingCodes.find((code) => !input.seen.has(code)) ?? null;
  if (!fresh) return { openCode: null };
  input.seen.add(fresh);
  return { openCode: fresh };
}

/** Awarded lines only. Choice lists and removal notices are not priced lines. */
export function awardedGiftLines(snapshot: unknown): PromotionGiftLine[] {
  return readGiftAwards(snapshot).flatMap((award) => {
    if (giftNotice(award) || isCustomerChoice(award)) return [];
    return award.giftItems;
  });
}

export function giftDisplayName(line: PromotionGiftLine, t: Translator = pageTranslator()): string {
  const name = line.name?.trim();
  if (name && !name.includes(":")) return name;
  if (line.sku.includes(":")) return t("checkout.confirmation.freeGift");
  return name || line.sku;
}

/** Server gifts are free. This does not adjust cart totals. */
export function giftUnitPrice(): number {
  return 0;
}

/** The shop name of an earned gift that is out of stock (its first SKU the catalog knows). */
export function unavailableGiftName(
  award: PromotionGiftAward,
  catalog: ReadonlyMap<string, { title: string }>,
): string | null {
  for (const sku of award.unavailableSkus ?? []) {
    const title = catalog.get(sku)?.title?.trim();
    if (title) return title;
  }
  return null;
}
