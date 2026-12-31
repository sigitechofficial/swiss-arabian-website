import type { ProductSummary } from "@/features/catalog/types/product";
import { promoPriceForProduct, readPromotionDiscovery } from "@/features/promotions/types/discovery";
import { apiGet } from "@/lib/api/apiClient";
import { storefrontContextQuery, type StorefrontContextInput } from "@/lib/storefront/context";

/** A page does not wait longer for the offers than this: it then names the list price. */
const OFFERS_TIMEOUT_MS = 5_000;

/**
 * The price a visitor without an account pays for a product: its automatic offer price when that is
 * below its price (the browser's `productDisplayPrice` rule), else its price. For what search
 * engines and shared links read (structured data, Open Graph), which must name the price the page
 * shows (BUG-046). The page is rendered again every few minutes, so an offer that starts or ends
 * follows then. When the offers cannot be read: the product's price.
 */
export async function guestProductPrice(
  product: Pick<ProductSummary, "id" | "price"> | null | undefined,
  market: StorefrontContextInput,
): Promise<number | null> {
  const price = product?.price ?? null;
  if (!product || price == null) return null;
  try {
    const query = new URLSearchParams(storefrontContextQuery(market));
    query.set("productIds", product.id);
    const answer = await apiGet<unknown>(`/storefront/promotions/discovery?${query}`, {
      skipAuth: true,
      signal: AbortSignal.timeout(OFFERS_TIMEOUT_MS),
    });
    const offer = promoPriceForProduct(readPromotionDiscovery(answer), product.id);
    return offer != null && offer > 0 && offer < price ? offer : price;
  } catch {
    return price;
  }
}
