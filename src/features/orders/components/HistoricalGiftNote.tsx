"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { readGiftAwards } from "@/features/promotions/types/promotions";

/** An order line as the note reads it: whether it is a free gift (older answers leave it out). */
type GiftNoteLine = { isGift?: boolean };

/**
 * Whether the order really has a free gift. The order's own items say so: a gift line still on
 * the order. An offer alone does not: a "choose your gift" offer the shopper skipped, or a gift
 * cancelled with the items that earned it, gives no gift (QA 18 Dec: an order with no gift said
 * "Free gift included"). Answers without `isGift` on their lines fall back to the gifts the offer
 * actually gave (its gift items), never to the choices it only offered.
 */
export function orderHasFreeGift(lines: readonly GiftNoteLine[] | undefined, snapshot: unknown): boolean {
  if (lines?.some((line) => typeof line.isGift === "boolean")) {
    return lines.some((line) => line.isGift === true);
  }
  return readGiftAwards(snapshot).some((award) => award.giftItems.length > 0);
}

/** Stored gift award. Does not recompute eligibility or price. */
export function HistoricalGiftNote({
  snapshot,
  lines,
  className,
}: {
  snapshot: unknown;
  /** The order's lines still on it (cancelled lines left out). */
  lines?: readonly GiftNoteLine[];
  className: string;
}) {
  const t = useShopCopy();
  if (!orderHasFreeGift(lines, snapshot)) return null;
  return <p className={className}>{t("orders.freeGiftIncluded")}</p>;
}
