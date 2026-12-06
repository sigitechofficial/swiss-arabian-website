import { firstCurrencyCode, parseMoney, readCurrencyCode } from "@/lib/format/money";

/**
 * A product's `priceSummary` as the storefront API sends it on every card, product page,
 * rail, wishlist item and shoppable video (`{ price, currencyCode, hasValidPrice, compareAtPrice }`).
 */
export type ApiPriceSummaryLike = {
  price?: unknown;
  currencyCode?: unknown;
  hasValidPrice?: unknown;
  compareAtPrice?: unknown;
  markdown?: unknown;
} | null | undefined;

/** A markdown as the server decided it (UAE-G450): the was-price and the whole percentage off. */
export type Markdown = { compareAtPrice: number; percentOff: number };

/**
 * The server's markdown (`priceSummary.markdown`), or null. The website never compares the
 * was-price with the price or works out a percentage: both brands and the chat show these numbers.
 */
export function readMarkdown(summary: ApiPriceSummaryLike): Markdown | null {
  const raw = summary?.markdown;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const row = raw as Record<string, unknown>;
  const compareAtPrice = parseMoney(row.compareAtPrice);
  const percentOff = typeof row.percentOff === "number" && Number.isInteger(row.percentOff) ? row.percentOff : null;
  if (compareAtPrice == null || compareAtPrice <= 0 || percentOff == null || percentOff < 0) return null;
  return { compareAtPrice, percentOff };
}

/**
 * The selling price to show, or null — the same rule the backend's cart and checkout use
 * (`snapshot-price.util.ts`): a price only when the market says it is valid AND it is a
 * positive amount. A missing flag is not a price, so a card never offers what the bag refuses.
 */
export function readSellingPrice(summary: ApiPriceSummaryLike, priceValue?: unknown): number | null {
  if (!summary || summary.hasValidPrice !== true) return null;
  const price = parseMoney(priceValue ?? summary.price);
  return price != null && price > 0 ? price : null;
}

/** The summary's currency code ("KWD"), or null when it has none. */
export function readPriceCurrency(summary: ApiPriceSummaryLike): string | null {
  return readCurrencyCode(summary?.currencyCode);
}

/** A selling price with its currency. `price` is null whenever `currency` is. */
export type SellingMoney = { price: number | null; currency: string | null };

/**
 * The selling price and its currency, read once where product data enters the website.
 *
 * The currency is the summary's own, else the market the response (or request) was for —
 * `marketCurrency` is the API's `context.currencyCode`, or the selected market's. The storefront
 * API sends a currency with every price in a resolved market, so this is the whole rule:
 * a price whose currency is not known is not shown or sold (null), never shown in a default
 * currency (AED in Kuwait would be a wrong price).
 */
export function readSellingMoney(
  summary: ApiPriceSummaryLike,
  marketCurrency?: string | null,
  priceValue?: unknown,
): SellingMoney {
  const currency = firstCurrencyCode(summary?.currencyCode, marketCurrency);
  return {
    price: currency ? readSellingPrice(summary, priceValue) : null,
    currency,
  };
}
