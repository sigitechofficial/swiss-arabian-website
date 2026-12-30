import { productDisplayPrice, type DisplayPrice, type DisplayPriceInput } from "@/features/catalog/utils/displayPrice";

/**
 * A stand-in for `@/features/promotions/hooks/useProductDisplayPrice` in component tests that are
 * not about prices: the REAL display rule, with this shopper's automatic-discount prices taken from
 * `testPromoPrices` (empty: list price and markdown only) instead of a discovery request.
 *
 *   vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => import("@/test/displayPriceMock"));
 */
export const testPromoPrices: Record<string, number> = {};

type Input = (DisplayPriceInput & { id?: string | null }) | null | undefined;

const promoOf = (product: Input) => (product?.id ? (testPromoPrices[product.id] ?? null) : null);

export function useProductPromoPrice(productId: string | null | undefined): number | null {
  return productId ? (testPromoPrices[productId] ?? null) : null;
}

export function useProductDisplayPrice(product: Input): DisplayPrice | null {
  return productDisplayPrice(product, promoOf(product));
}

export function useProductDisplayPrices(products: Input[]): Array<DisplayPrice | null> {
  return products.map((product) => productDisplayPrice(product, promoOf(product)));
}

/** Offer lines per product id for tests that show them (empty: no offer). */
export const testProductOffers: Record<string, { badge: string; title: string | null; percent: number | null }> = {};

export function useProductOffer(productId: string | null | undefined) {
  return productId ? (testProductOffers[productId] ?? null) : null;
}

export function primeProductPromoPrices() {}

export function loadProductPromoPrice() {
  return Promise.resolve(null);
}
