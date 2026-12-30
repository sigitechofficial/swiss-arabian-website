import {
  appliedCoupon,
  shippingDiscountAmount,
  visibleApplied,
  type PromotionApplied,
  type PromotionSnapshotV1,
} from "../types/promotions";

/** An offer as the shopper saw it in the bag: enough to name it once it is gone. */
export type QuotedOffer = Pick<PromotionApplied, "kind" | "code" | "label" | "labels">;

/** What the last server answer gave for the bag: which items, which offers, how much off. */
export type QuotedOffers = { bag: string; offers: QuotedOffer[]; saving: number };

/** The items of a bag, whatever their order. */
export function bagKey(lines: ReadonlyArray<{ variantId: string; quantity: number }>, currency: string | null): string {
  return [currency ?? "", ...lines.map((line) => `${line.variantId}:${line.quantity}`).sort()].join("|");
}

export function quotedOffers(bag: string, snapshot: PromotionSnapshotV1 | null | undefined): QuotedOffers {
  return {
    bag,
    offers: visibleApplied(snapshot)
      .filter((offer) => offer.code && offer.kind !== "GIFT_CARD")
      .map(({ kind, code, label, labels }) => ({ kind, code, label, labels })),
    saving: (Number(snapshot?.totals?.discountTotal) || 0) + shippingDiscountAmount(snapshot),
  };
}

const sameCode = (a: string | null | undefined, b: string | null | undefined) =>
  Boolean(a) && a?.trim().toUpperCase() === b?.trim().toUpperCase();

/**
 * The offers the shop stopped giving while the bag stayed the same, so its price went up: paused,
 * ended or changed by the shop. A code the shopper took off themselves is not one of them: a code
 * the shop stopped is refused in the answer.
 */
export function endedOffers(
  before: QuotedOffers | null | undefined,
  now: QuotedOffers,
  snapshot: PromotionSnapshotV1 | null | undefined,
): QuotedOffer[] {
  if (!before || before.bag !== now.bag || !(before.saving - now.saving >= 0.005)) return [];
  const refused = (code: string | null) => (snapshot?.rejected ?? []).some((row) => sameCode(row.code, code));
  return before.offers.filter(
    (offer) =>
      !now.offers.some((current) => sameCode(current.code, offer.code)) &&
      (offer.kind !== "COUPON" || (!appliedCoupon(snapshot) && refused(offer.code))),
  );
}
