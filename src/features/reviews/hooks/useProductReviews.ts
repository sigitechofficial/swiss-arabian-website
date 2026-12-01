"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { retryTransientFailures } from "@/lib/api/queryRetry";
import { useApiQuery } from "@/lib/api/queryHooks";
import { useMarket } from "@/providers/MarketProvider";
import { reviewsKeys } from "../api/reviews.keys";
import {
  fetchMyReviews,
  fetchPublicReviews,
  fetchReviewSummary,
  findOwnReviewForProduct,
  MY_REVIEWS_PAGE_SIZE,
  REVIEWS_PAGE_SIZE,
} from "../api/reviews.service";
import type { ReviewSort } from "../types/reviews";

/** Up to two retries, for transient failures only: a 4xx (not found, forbidden) is final. */
const retryTransientTwice = retryTransientFailures(2);

/** The selected market's zone code; empty until the market is known (the queries wait for it). */
export function useReviewZoneCode(): string {
  const { marketId } = useMarket();
  return marketId?.trim() ?? "";
}

export function useProductReviewSummary(
  productKey: string,
  enabled = true,
) {
  const zoneCode = useReviewZoneCode();
  return useApiQuery(
    reviewsKeys.summary(productKey, zoneCode),
    () => fetchReviewSummary(productKey, zoneCode),
    { enabled: enabled && Boolean(productKey) && Boolean(zoneCode), retry: retryTransientTwice },
  );
}

export function useProductReviewFeed(
  productKey: string,
  sort: ReviewSort,
  enabled = true,
) {
  const zoneCode = useReviewZoneCode();
  return useInfiniteQuery({
    queryKey: reviewsKeys.infinite(productKey, zoneCode, sort),
    queryFn: ({ pageParam }) =>
      fetchPublicReviews(productKey, {
        zoneCode,
        sort,
        limit: REVIEWS_PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const next = (lastPage.offset ?? 0) + lastPage.items.length;
      return next < lastPage.total ? next : undefined;
    },
    enabled: enabled && Boolean(productKey) && Boolean(zoneCode),
    retry: retryTransientTwice,
  });
}

export function useMyReviewsFeed(status?: string | null, enabled = true) {
  return useInfiniteQuery({
    queryKey: reviewsKeys.mineInfinite(status),
    queryFn: ({ pageParam }) =>
      fetchMyReviews({
        status,
        limit: MY_REVIEWS_PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const next = (lastPage.offset ?? 0) + lastPage.items.length;
      return next < lastPage.total ? next : undefined;
    },
    enabled,
  });
}

export function useOwnReviewForProduct(productId: string, enabled = true) {
  return useApiQuery(
    [...reviewsKeys.mine(), "by-product", productId] as const,
    () => findOwnReviewForProduct(productId),
    { enabled: enabled && Boolean(productId) },
  );
}
