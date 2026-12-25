"use client";

import { useState } from "react";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { toastApiError } from "@/lib/api/toastApiError";
import { fetchProductReviews } from "../api/reviews.service";
import type { ReviewSort, StorefrontPdpReviews, StorefrontPublicReview } from "../types/pdpReviews";

export type ReviewFilters = { sort: ReviewSort; verified: boolean; rating: number | null };

/**
 * The product page's review list, shared by every brand: starts from the
 * reviews the product payload carries, then sorts / filters (verified, star
 * rating) and pages through `GET …/products/:id/reviews` (the reviews this market shows).
 * `shown` grows by `nextRow` with "View more"; pages load only when needed.
 */
export function usePdpReviewList(
  productId: string,
  reviews: StorefrontPdpReviews | null | undefined,
  {
    firstRow,
    nextRow,
    pageSize = 24,
    onError = toastApiError,
  }: { firstRow: number; nextRow: number; pageSize?: number; onError?: (error: unknown) => void },
) {
  const market = useSelectedCatalogMarket();
  const [sort, setSort] = useState<ReviewSort>(reviews?.sort ?? "useful");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [items, setItems] = useState<StorefrontPublicReview[]>(reviews?.items ?? []);
  const [total, setTotal] = useState(reviews?.total ?? 0);
  // How far the server's list was read. Not `items.length`: a page can hold a review we have already.
  const [read, setRead] = useState(reviews?.items.length ?? 0);
  const [shown, setShown] = useState(firstRow);
  const [loading, setLoading] = useState(false);

  async function load(next: ReviewFilters, offset = 0) {
    setLoading(true);
    try {
      const page = await fetchProductReviews(
        productId,
        { sort: next.sort, verified: next.verified, rating: next.rating, offset, limit: pageSize },
        market,
      );
      setItems((prev) => {
        if (offset === 0) return page.items;
        // A review published meanwhile moves the pages by one: never show one twice.
        const have = new Set(prev.map((r) => r.reviewId));
        return [...prev, ...page.items.filter((r) => !have.has(r.reviewId))];
      });
      setTotal(page.total);
      // An empty page is the end, whatever the count says.
      setRead(page.items.length ? offset + page.items.length : page.total);
    } catch (error) {
      onError(error);
    } finally {
      setLoading(false);
    }
  }

  function applyFilters(next: Partial<ReviewFilters>) {
    const value: ReviewFilters = {
      sort: next.sort ?? sort,
      verified: next.verified ?? verifiedOnly,
      rating: next.rating === undefined ? starFilter : next.rating,
    };
    setSort(value.sort);
    setVerifiedOnly(value.verified);
    setStarFilter(value.rating);
    setShown(firstRow);
    void load(value);
  }

  async function viewMore() {
    const nextShown = shown + nextRow;
    if (nextShown > items.length && read < total) {
      await load({ sort, verified: verifiedOnly, rating: starFilter }, read);
    }
    setShown(nextShown);
  }

  return {
    sort,
    verifiedOnly,
    starFilter,
    items,
    total,
    shown,
    loading,
    visible: items.slice(0, shown),
    /** More reviews exist (loaded or not) than are shown. */
    hasMore: shown < items.length || read < total,
    applyFilters,
    viewMore,
  };
}
