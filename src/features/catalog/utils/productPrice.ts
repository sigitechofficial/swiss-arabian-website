import type { ProductSummary } from "../types/product";

/** A product's price that can be shown: the amount and the currency it is in. */
export type ProductPrice = { amount: number; currency: string };

/**
 * The product's price with its currency, or null when it has no price to show or sell —
 * no price, or no known currency (see `readSellingMoney`). Never a default currency.
 */
export function productPrice(product: {
  price: ProductSummary["price"];
  currency?: ProductSummary["currency"];
}): ProductPrice | null {
  const { price, currency } = product;
  return price != null && Number.isFinite(price) && currency ? { amount: price, currency } : null;
}

/** True when the product has a price to show, in a known currency (narrows both fields). */
export function hasProductPrice<T extends { price: ProductSummary["price"]; currency?: ProductSummary["currency"] }>(
  product: T,
): product is T & { price: number; currency: string } {
  return productPrice(product) != null;
}
