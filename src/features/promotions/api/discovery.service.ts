import { shopperGet } from "@/lib/api/apiClient";
import { storefrontCartQuery } from "@/features/cart/api/cart.service";
import { readPromotionDiscovery, type PromotionDiscovery } from "../types/discovery";

/** The market's offers for these products, written in the page's language `locale` (QA-97). */
export async function fetchPromotionDiscovery(
  productIds: string[],
  locale: string,
): Promise<PromotionDiscovery> {
  const params = storefrontCartQuery();
  const ids = [...new Set(productIds.map((id) => id.trim()).filter(Boolean))].slice(0, 48);
  if (ids.length) params.set("productIds", ids.join(","));
  params.set("locale", locale);
  const data = await shopperGet<unknown>(`/storefront/promotions/discovery?${params.toString()}`);
  return readPromotionDiscovery(data);
}
