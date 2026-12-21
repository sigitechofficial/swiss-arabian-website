import { shopperGet } from "@/lib/api/apiClient";
import { storefrontCartQuery } from "@/features/cart/api/cart.service";
import { readPromotionDiscovery, type PromotionDiscovery } from "../types/discovery";

/**
 * The longest a price waits for this shopper's discount answer from this endpoint (UAE-G1279). The
 * amount stays hidden while the answer is pending (one price from product page to bag, G1158); with
 * no limit, an answer that never came hid the price for good. After this the price settles as it does
 * when the request fails: the list price.
 */
export const PROMO_ANSWER_TIMEOUT_MS = 8_000;

/** The discount answer did not come within PROMO_ANSWER_TIMEOUT_MS. */
export class PromoAnswerTimeout extends Error {
  constructor() {
    super(`No discount answer within ${PROMO_ANSWER_TIMEOUT_MS} ms`);
    this.name = "PromoAnswerTimeout";
  }
}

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
