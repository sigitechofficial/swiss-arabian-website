"use client";

import { useState } from "react";
import { toastApiError } from "@/lib/api/toastApiError";
import type { ReviewSort, StorefrontPublicReview } from "../types/pdpReviews";

export type ReviewFilters = { sort: ReviewSort; verified: boolean; rating: number | null };

type ReviewPage<T> = { items: T[]; total: number };

/**
 * A list of reviews that grows: starts from the page the server rendered, then sorts / filters
 * (verified, star rating) and pages through `fetchPage` (the reviews this market shows).
 * `shown` grows by `nextRow` with "View more"; pages load only when needed.
 */
export function useReviewList<T extends StorefrontPublicReview>(
  fetchPage: (query: ReviewFilters & { offset: number; limit: number }) => Promise<ReviewPage<T>>,
  reviews: (ReviewPage<T> & { sort: ReviewSort }) | null | undefined,
  {
    firstRow,
    nextRow,
    pageSize = 24,
    onError = toastApiError,
  }: { firstRow: number; nextRow: number; pageSize?: number; onError?: (error: unknown) => void },
) {
  const [sort, setSort] = useState<ReviewSort>(reviews?.sort ?? "useful");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [items, setItems] = useState<T[]>(reviews?.items ?? []);
  const [total, setTotal] = useState(reviews?.total ?? 0);
  // How far the server's list was read. Not `items.length`: a page can hold a review we have already.
  const [read, setRead] = useState(reviews?.items.length ?? 0);
  const [shown, setShown] = useState(firstRow);
  const [loading, setLoading] = useState(false);

  async function load(next: ReviewFilters, offset = 0) {
    setLoading(true);
    try {
      const page = await fetchPage({ ...next, offset, limit: pageSize });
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

export type ReviewList<T extends StorefrontPublicReview = StorefrontPublicReview> = ReturnType<
  typeof useReviewList<T>
>;
