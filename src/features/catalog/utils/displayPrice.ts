import { promoPriceBelow } from "../components/MarkdownPrice";
import type { Markdown } from "./priceSummary";
import { productPrice } from "./productPrice";

/**
 * The one unit price a shopper sees for a product, on every screen of both brands (D56 root fix,
 * audit AUD-01/02/03/13): the list price, its markdown and the automatic product discount
 * (contract C5) joined by one rule, so no screen re-derives it.
 *
 * - `now`: the price the bag will charge for one unit: the automatic-discount price when the
 *   server sent one below the price (`promoPriceBelow`), else the price.
 * - `was`: the price before it, struck: with a discount, the compare-at price when the product is
 *   also marked down, else the price; with a markdown only, its compare-at price; else null.
 * - `percentOff`: the server's markdown percentage, only when `now` is the marked-down price (an
 *   automatic discount carries none: the website never works out a percentage).
 * - `promoPercent`: the server's percentage of the automatic discount behind `now` ("50% off"), only
 *   when it is exactly what took `was` to `now`; never another offer's (a bundle's 20%).
 * - `source`: which of the three `now` is.
 * - `pending`: this shopper's automatic-discount answer has not arrived yet, so `now` (the list or
 *   marked-down price) may not be what the bag charges. No screen shows an amount while it is true:
 *   it shows `PendingPrice` instead (one price from product page to bag, 2026-12-19: the product page
 *   said 40.00 on load while the bag charged 32.00).
 */
export type DisplayPrice = {
  now: number;
  was: number | null;
  percentOff: number | null;
  promoPercent?: number | null;
  currency: string;
  source: "promo" | "markdown" | "list";
  pending?: boolean;
};

/** What a product needs for its display price; every product shape of the storefront has these. */
export type DisplayPriceInput = {
  price: number | null | undefined;
  currency?: string | null;
  markdown?: Markdown | null;
};

/** Null when the product has no price in a known currency (it reads "unavailable" instead). */
export function productDisplayPrice(
  product: DisplayPriceInput | null | undefined,
  promoPrice: number | null | undefined,
  promoPercent: number | null = null,
  /** The shopper's automatic-discount answer is still outstanding (see `DisplayPrice.pending`). */
  pending = false,
): DisplayPrice | null {
  if (!product) return null;
  const money = productPrice({ price: product.price ?? null, currency: product.currency ?? null });
  if (!money) return null;
  if (pending) {
    return { now: money.amount, was: null, percentOff: null, currency: money.currency, source: "list", pending: true };
  }
  const markdown = product.markdown ?? null;
  const promo = promoPriceBelow(money.amount, promoPrice);
  if (promo != null) {
    const was = markdown?.compareAtPrice ?? money.amount;
    const price: DisplayPrice = { now: promo, was, percentOff: null, currency: money.currency, source: "promo" };
    // Within a minor unit: the server rounds the price, never the percentage.
    const exact = promoPercent != null && promoPercent > 0 && Math.abs(was * (1 - promoPercent / 100) - promo) < 0.01;
    return exact ? { ...price, promoPercent } : price;
  }
  if (markdown) {
    return {
      now: money.amount,
      was: markdown.compareAtPrice,
      percentOff: markdown.percentOff > 0 ? markdown.percentOff : null,
      currency: money.currency,
      source: "markdown",
    };
  }
  return { now: money.amount, was: null, percentOff: null, currency: money.currency, source: "list" };
}

/** The sum of what each product costs now, or null when any of them has no price (a bundle "Add all"). */
export function displayPriceTotal(prices: Array<DisplayPrice | null>): { amount: number; currency: string } | null {
  if (!prices.length || prices.some((price) => price == null || price.pending)) return null;
  const known = prices as DisplayPrice[];
  const currency = known[0].currency;
  if (known.some((price) => price.currency !== currency)) return null;
  return { amount: known.reduce((sum, price) => sum + price.now, 0), currency };
}

/** The amount a screen may show for a display price: none while it is pending or unknown. */
export function shownPrice(price: DisplayPrice | null | undefined): DisplayPrice | null {
  return price && !price.pending ? price : null;
}
