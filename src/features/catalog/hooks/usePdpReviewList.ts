"use client";

import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { fetchProductReviews } from "../api/reviews.service";
import type { StorefrontPdpReviews } from "../types/pdpReviews";
import { useReviewList } from "./useReviewList";

export type { ReviewFilters } from "./useReviewList";

/**
 * The product page's review list, shared by every brand: starts from the reviews the product
 * payload carries, then reads `GET …/products/:id/reviews`.
 */
export function usePdpReviewList(
  productId: string,
  reviews: StorefrontPdpReviews | null | undefined,
  options: Parameters<typeof useReviewList>[2],
) {
  const market = useSelectedCatalogMarket();
  return useReviewList((query) => fetchProductReviews(productId, query, market), reviews, options);
}
