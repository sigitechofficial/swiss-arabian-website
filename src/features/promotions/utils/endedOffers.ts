import { currencyDigits } from "@/lib/format/money";
import {
  appliedCoupon,
  visibleApplied,
  type PromotionApplied,
  type PromotionSnapshotV1,
} from "../types/promotions";

/** An offer as the shopper saw it in the bag: enough to name it once it is gone. */
export type QuotedOffer = Pick<PromotionApplied, "kind" | "code" | "label" | "labels">;

/** What the last server answer gave for the bag: which items, which offers, and what it costs with delivery. */
export type QuotedOffers = { bag: string; offers: QuotedOffer[]; price: number | null };

/** The price of the bag before anything is paid: points, gift cards and store credit are payments. */
function bagPrice(totals: PromotionSnapshotV1["totals"] | null | undefined): number | null {
  if (totals?.amountPayable == null) return null;
  const { amountPayable, loyaltyApplied, giftCardApplied, storeCreditApplied } = totals;
  const price = [amountPayable, loyaltyApplied, giftCardApplied, storeCreditApplied].reduce(
    (sum, amount) => sum + Number(amount ?? 0),
    0,
  );
  return Number.isFinite(price) ? price : null;
}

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
    price: bagPrice(snapshot?.totals),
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
  if (before?.bag !== now.bag || before.price == null || now.price == null) return [];
  // Half a minor unit of the bag's own currency: a fils in Kuwait is a higher price, a rounding error is not.
  if (now.price - before.price < 0.5 / 10 ** currencyDigits(snapshot?.context?.currencyCode)) return [];
  const refused = (code: string | null) => (snapshot?.rejected ?? []).some((row) => sameCode(row.code, code));
  return before.offers.filter(
    (offer) =>
      !now.offers.some((current) => sameCode(current.code, offer.code)) &&
      (offer.kind !== "COUPON" || (!appliedCoupon(snapshot) && refused(offer.code))),
  );
}
