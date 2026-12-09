import type { MessageKey } from "@/lib/i18n/messages";

/**
 * A shopper badge on a product card, as a kind (its words live in the message files). Which card
 * shows one is decided by the backend from the market's badge rules, kept in the admin (UAE-G645,
 * decision 44): the website keeps no tag words or product lists of its own.
 */
export type ProductBadge = "new" | "bestSeller";

/** The badge's label (`t(PRODUCT_BADGE_LABEL[badge])`). */
export const PRODUCT_BADGE_LABEL: Record<ProductBadge, MessageKey> = {
  new: "catalog.badge.new",
  bestSeller: "catalog.badge.bestSeller",
};

/** The card's `merchBadge` as the backend sends it (NEW, BEST_SELLER); anything else is no badge. */
export function productBadgeFromApi(value: unknown): ProductBadge | null {
  if (value === "NEW") return "new";
  if (value === "BEST_SELLER") return "bestSeller";
  return null;
}
