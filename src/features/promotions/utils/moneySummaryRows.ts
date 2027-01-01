/**
 * The money rows of a bag, checkout or order summary, on both brands (audit batch 2: AUD-04, AUD-05,
 * AUD-14, UAE-G1079). Which rows a summary has and in which order is decided here, once; each brand
 * only words and styles them. Before this the rules were copied by hand into five places and drifted:
 * the Sapil bag had no delivery-discount row (D81), the Swiss Arabian order page left out gift card,
 * points and what was charged (D82) and listed the offers' saving twice (AUD-05).
 *
 * Order: subtotal, discount (unless the offers are listed one by one), delivery, delivery discount,
 * tax, free gifts, total, then the tenders (points, gift cards, store credit, exchange credit), rounding, what goes back for
 * items cancelled after the order was placed, and the amount due (only
 * when tenders or rounding make it differ from the total), then the offers' total saving.
 */

/** How a tax line reads: added on top, or already in the prices (an informational row). */
export type MoneySummaryTax = {
  amount: number;
  pricesIncludeTax: boolean;
  taxLabel?: string | null;
  taxLabels?: Readonly<Record<string, string>> | null;
};

export type MoneySummaryRow =
  | { kind: "subtotal"; amount: number }
  /** The merchandise discount as one row; `couponCode` when a code gave it. */
  | { kind: "discount"; amount: number; couponCode: string | null }
  /**
   * Delivery. `charged`: the fee (> 0). `free`: 0. `atCheckout`: no delivery figure yet (the market
   * has no delivery method the bag can price): the surface says it is worked out at checkout, or
   * leaves the row out. `was`: the method's own fee, above what is charged (struck out beside it).
   */
  | { kind: "shipping"; state: "charged" | "free" | "atCheckout" | "unavailable"; amount: number | null; estimated: boolean; was?: number }
  | { kind: "shippingDiscount"; amount: number }
  | { kind: "tax"; tax: MoneySummaryTax }
  | { kind: "freeGift"; name: string; quantity: number }
  /** `final`: no tenders or rounding follow, so the total is what is paid. */
  | { kind: "total"; amount: number; final: boolean }
  | { kind: "loyalty"; points: number | null; amount: number; currency: string | null }
  | { kind: "giftCard"; key: string; maskedCode: string | null; amount: number; currency: string | null }
  | { kind: "storeCredit"; amount: number }
  /** A replacement order: the part covered by the item sent back. */
  | { kind: "exchangeCredit"; amount: number }
  | { kind: "rounding"; amount: number }
  /** An order that lost items after it was paid: the part of the tenders that goes back for them. */
  | { kind: "cancelledRefund"; amount: number }
  | { kind: "amountDue"; amount: number }
  | { kind: "savings"; amount: number };

export type MoneySummaryInput = {
  subtotal: number;
  discount: number;
  couponCode?: string | null;
  /**
   * Each offer is already a row of its own above the totals (checkout, order pages): no second
   * "Discount" row with their sum. See `offersCoverDiscount`.
   */
  offersListed?: boolean;
  /**
   * Delivery: a number (0 = free), `null` = no delivery figure yet. `undefined` = delivery is not
   * part of this summary at all (no row).
   */
  shipping?: number | null;
  /** No delivery option exists for this address: the row says so, whatever the figure (ST-45). */
  shippingUnavailable?: boolean;
  /** The delivery method's own fee before free delivery, from the server; null or absent: not known. */
  deliveryListFee?: number | null;
  /** The delivery figure is the bag's estimate of the standard method, not a chosen method. */
  shippingEstimated?: boolean;
  shippingDiscount?: number;
  /**
   * The delivery offers are listed one by one above the totals (D137): delivery then reads what is
   * left to pay for it ("Free"), with no second "Delivery discount" row for the same saving.
   */
  deliveryOffersListed?: boolean;
  tax?: MoneySummaryTax | null;
  freeGifts?: ReadonlyArray<{ name: string; quantity: number }>;
  total: number;
  loyalty?: { points?: number | null; amount: number; currency?: string | null } | null;
  giftCards?: ReadonlyArray<{ key: string; maskedCode?: string | null; amount: number; currency?: string | null }>;
  /** Paid from the shopper's store credit. */
  storeCredit?: number | null;
  /** On a replacement order: what the item sent back covered. */
  exchangeCredit?: number | null;
  /**
   * The order has items cancelled after it was placed: its total is lower now, but the tenders are still
   * what was taken at first. Without a row for the difference the summary does not add up ("Total 150,
   * Paid by gift card −230").
   */
  hasCancelledItems?: boolean;
  /** The server's payable rounding (≤ 0): what is due was rounded down to the market's step. */
  payableRounding?: number | null;
  /** What the payment method collects, as the server worked it out. */
  amountPayable?: number | null;
  /** The offers' saving on the lines (QA-85): shown last. */
  totalSavings?: number;
};

const positive = (value: number | null | undefined): value is number =>
  value != null && Number.isFinite(value) && value > 0;

/**
 * The offers listed above the totals already add up to the discount (within half a minor unit):
 * the "Discount" row would show the same saving a second time.
 */
export function offersCoverDiscount(listedOfferSaving: number, discount: number): boolean {
  return discount > 0 && Math.abs(listedOfferSaving - discount) < 0.005;
}

/**
 * What is collected differs from the total (tenders or rounding): the summary then shows the total,
 * the tenders and the amount due, and the big figure reads "To pay".
 */
export function payableDiffers(total: number | null | undefined, amountPayable: number | null | undefined): boolean {
  return (
    total != null &&
    amountPayable != null &&
    Number.isFinite(total) &&
    Number.isFinite(amountPayable) &&
    Math.abs(amountPayable - total) >= 0.0005
  );
}

/**
 * What delivery costs after its delivery discount, never below 0 (a one-line delivery figure, as the
 * bag drawer shows it). Null when there is no delivery figure yet.
 */
export function deliveryAfterDiscount(shipping: number | null | undefined, shippingDiscount: number | null | undefined): number | null {
  if (shipping == null || !Number.isFinite(shipping)) return null;
  const off = shippingDiscount != null && Number.isFinite(shippingDiscount) && shippingDiscount > 0 ? shippingDiscount : 0;
  return Math.max(0, shipping - off);
}

/**
 * What free or reduced delivery saves (owner, 2026-12-17: a fee that is struck out is counted): the
 * method's own fee less what delivery costs after its discount. 0 when the fee is not known, so a
 * market that never charges for delivery claims no saving.
 */
export function deliverySaving(
  listFee: number | null | undefined,
  shipping: number | null | undefined,
  shippingDiscount: number | null | undefined,
): number {
  const net = deliveryAfterDiscount(shipping, shippingDiscount);
  return positive(listFee) && net != null ? Math.max(0, listFee - net) : 0;
}

export function moneySummaryRows(input: MoneySummaryInput): MoneySummaryRow[] {
  const rows: MoneySummaryRow[] = [{ kind: "subtotal", amount: input.subtotal }];
  if (positive(input.discount) && !input.offersListed) {
    rows.push({ kind: "discount", amount: input.discount, couponCode: input.couponCode?.trim() || null });
  }
  const netDelivery = input.deliveryOffersListed ? deliveryAfterDiscount(input.shipping, input.shippingDiscount) : null;
  if (input.shippingUnavailable) {
    rows.push({ kind: "shipping", state: "unavailable", amount: null, estimated: false });
  } else if (input.shipping !== undefined) {
    const estimated = input.shippingEstimated === true;
    const shown = netDelivery ?? input.shipping;
    if (shown == null) {
      rows.push({ kind: "shipping", state: "atCheckout", amount: null, estimated });
    } else {
      rows.push({
        kind: "shipping",
        state: shown > 0 ? "charged" : "free",
        amount: shown,
        estimated,
        ...(positive(input.deliveryListFee) && input.deliveryListFee > shown ? { was: input.deliveryListFee } : {}),
      });
    }
  }
  // A delivery discount is shown only against a delivery the summary charges, and only when the
  // delivery offers are not already listed above (D137).
  if (!input.deliveryOffersListed && positive(input.shippingDiscount) && input.shipping != null && input.shipping > 0) {
    rows.push({ kind: "shippingDiscount", amount: Math.min(input.shippingDiscount, input.shipping) });
  }
  if (input.tax && positive(input.tax.amount)) rows.push({ kind: "tax", tax: input.tax });
  for (const gift of input.freeGifts ?? []) rows.push({ kind: "freeGift", name: gift.name, quantity: gift.quantity });

  const loyalty = input.loyalty && positive(input.loyalty.amount) ? input.loyalty : null;
  const cards = (input.giftCards ?? []).filter((card) => positive(card.amount));
  const rounding = input.payableRounding != null && input.payableRounding < 0 ? input.payableRounding : null;
  const payable = input.amountPayable;
  // Tenders and rounding explain a gap between the total and what is collected; with no gap there
  // is nothing to explain and the total is what is paid.
  const showPayable = payableDiffers(input.total, payable);

  rows.push({ kind: "total", amount: input.total, final: !showPayable });
  if (showPayable) {
    if (loyalty) rows.push({ kind: "loyalty", points: loyalty.points ?? null, amount: loyalty.amount, currency: loyalty.currency ?? null });
    for (const card of cards) {
      rows.push({ kind: "giftCard", key: card.key, maskedCode: card.maskedCode ?? null, amount: card.amount, currency: card.currency ?? null });
    }
    if (positive(input.storeCredit)) rows.push({ kind: "storeCredit", amount: input.storeCredit });
    if (positive(input.exchangeCredit)) rows.push({ kind: "exchangeCredit", amount: input.exchangeCredit });
    if (rounding != null) rows.push({ kind: "rounding", amount: Math.abs(rounding) });
    if (input.hasCancelledItems) {
      const tenders =
        (loyalty?.amount ?? 0) +
        cards.reduce((sum, card) => sum + card.amount, 0) +
        (positive(input.storeCredit) ? input.storeCredit : 0) +
        (positive(input.exchangeCredit) ? input.exchangeCredit : 0);
      const back = tenders + Math.abs(rounding ?? 0) + (payable as number) - input.total;
      if (back >= 0.0005) rows.push({ kind: "cancelledRefund", amount: back });
    }
    rows.push({ kind: "amountDue", amount: payable as number });
  }
  if (positive(input.totalSavings)) rows.push({ kind: "savings", amount: input.totalSavings });
  return rows;
}
