import { firstCurrencyCode } from "@/lib/format/money";
import type {
  CheckoutItemSummary,
  CheckoutSessionResponse,
} from "../types/checkout";
import { storeCreditAppliedFrom, visibleGiftCards, type PromotionApplied } from "@/features/promotions/types/promotions";

/**
 * What changed between the checkout the shopper saw and the one the server
 * re-quoted when they placed the order (checkout QA-048): an offer ended, a
 * price changed, an item went out of stock. Shown in the "Your order has
 * changed" step so they agree to the new order before anything is charged.
 */
export type OrderChanges = {
  /** Items no longer in the order (out of stock / unavailable). */
  removed: { sku: string; name: string }[];
  /** Items whose unit price changed. */
  repriced: { sku: string; name: string; from: number; to: number }[];
  /** Items now in the order that were not (the line's amount). */
  added: { sku: string; name: string; amount: number }[];
  /** Items whose quantity changed. */
  quantityChanged: { sku: string; name: string; from: number; to: number }[];
  /** The delivery fee, when it changed; null otherwise. */
  delivery: { from: number; to: number } | null;
  /** Offers that no longer apply / now apply (labels as the shopper sees them). */
  offersEnded: string[];
  offersAdded: string[];
  /** Gift cards no longer on the order (cancelled, paused, expired): their masked codes (BUG-019). */
  giftCardsRemoved: string[];
  /** What store credit pays, when it changed (spent in another tab, taken back, expired); else null. */
  storeCredit: { from: number; to: number } | null;
  total: { from: number; to: number };
  /** Amount left to pay after gift cards, points and store credit; null when not shown. */
  amountPayable: { from: number; to: number } | null;
  /** The quote's currency; null when neither quote names one. */
  currency: string | null;
  /** Nothing in the bag can be ordered right now. */
  nothingOrderable: boolean;
};

type Quote = Pick<CheckoutSessionResponse, "items" | "totalsEstimate" | "currency"> & {
  promotions?: CheckoutSessionResponse["promotions"];
  promotionSnapshot?: CheckoutSessionResponse["promotionSnapshot"];
};

const money = (value: string | null | undefined): number => {
  const parsed = Number(value ?? "");
  return Number.isFinite(parsed) ? parsed : 0;
};

const offerLabel = (offer: PromotionApplied): string =>
  (offer.label || offer.code || "").trim();

function appliedOffers(quote: Quote | null): string[] {
  const snapshot = quote?.promotions ?? quote?.promotionSnapshot ?? null;
  return (snapshot?.applied ?? [])
    .filter((offer) => offer.kind !== "GIFT_CARD")
    .map(offerLabel)
    .filter(Boolean);
}

function giftCardCodes(quote: Quote): string[] {
  return visibleGiftCards(quote.promotions ?? quote.promotionSnapshot)
    .map((card) => card.maskedCode)
    .filter((code): code is string => Boolean(code));
}

function bySku(items: CheckoutItemSummary[] | null | undefined) {
  const map = new Map<string, CheckoutItemSummary>();
  for (const item of items ?? []) {
    if (item.sku) map.set(item.sku, item);
  }
  return map;
}

/**
 * @param before the checkout the shopper was looking at
 * @param after the re-quoted checkout, or null when nothing can be ordered
 * @param nameOf the item name the shopper knows (from the bag)
 */
export function describeOrderChanges(
  before: Quote,
  after: Quote | null,
  nameOf: (sku: string) => string,
): OrderChanges {
  const was = bySku(before.items);
  const now = bySku(after?.items);
  const removed: OrderChanges["removed"] = [];
  const repriced: OrderChanges["repriced"] = [];
  const added: OrderChanges["added"] = [];
  const quantityChanged: OrderChanges["quantityChanged"] = [];
  for (const [sku, item] of now) {
    if (!was.has(sku)) added.push({ sku, name: nameOf(sku), amount: money(item.lineSubtotalEstimate) });
  }
  for (const [sku, item] of was) {
    const next = now.get(sku);
    if (!next) {
      removed.push({ sku, name: nameOf(sku) });
      continue;
    }
    const from = money(item.unitPriceEstimate);
    const to = money(next.unitPriceEstimate);
    if (from > 0 && to > 0 && from !== to) {
      repriced.push({ sku, name: nameOf(sku), from, to });
    }
    const qtyFrom = money(item.quantity);
    const qtyTo = money(next.quantity);
    if (qtyFrom > 0 && qtyTo > 0 && qtyFrom !== qtyTo) {
      quantityChanged.push({ sku, name: nameOf(sku), from: qtyFrom, to: qtyTo });
    }
  }
  const offersBefore = appliedOffers(before);
  const offersAfter = appliedOffers(after);
  const giftCardsAfter = after ? giftCardCodes(after) : null;
  const storeCreditFrom = storeCreditAppliedFrom(before.promotions ?? before.promotionSnapshot);
  const storeCreditTo = after ? storeCreditAppliedFrom(after.promotions ?? after.promotionSnapshot) : storeCreditFrom;
  const payableFrom = before.totalsEstimate?.amountPayable;
  const payableTo = after?.totalsEstimate?.amountPayable;
  const totalFrom = money(before.totalsEstimate?.total);
  const totalTo = after ? money(after.totalsEstimate?.total) : 0;
  const shippingFrom = money(before.totalsEstimate?.shipping);
  const shippingTo = after ? money(after.totalsEstimate?.shipping) : shippingFrom;
  return {
    removed,
    repriced,
    added,
    quantityChanged,
    delivery: after && shippingFrom !== shippingTo ? { from: shippingFrom, to: shippingTo } : null,
    offersEnded: offersBefore.filter((label) => !offersAfter.includes(label)),
    offersAdded: offersAfter.filter((label) => !offersBefore.includes(label)),
    // No re-quoted checkout: the card is not what stopped the order, so nothing is said about it.
    giftCardsRemoved: giftCardsAfter
      ? giftCardCodes(before).filter((code) => !giftCardsAfter.includes(code))
      : [],
    storeCredit: storeCreditFrom !== storeCreditTo ? { from: storeCreditFrom, to: storeCreditTo } : null,
    total: { from: totalFrom, to: totalTo },
    amountPayable:
      payableFrom != null && payableTo != null && money(payableTo) !== totalTo
        ? { from: money(payableFrom), to: money(payableTo) }
        : null,
    currency: firstCurrencyCode(after?.currency, before.currency),
    nothingOrderable: after == null || now.size === 0,
  };
}
