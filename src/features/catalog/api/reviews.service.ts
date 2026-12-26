import { apiDelete, apiGet, apiPost } from "@/lib/api/apiClient";
import { ApiClientError } from "@/lib/api/apiError";
import { storefrontContextQuery, type StorefrontContextInput } from "@/lib/storefront/context";
import type { ReviewSort, StorefrontReviewPage } from "../types/pdpReviews";
import { parseReviewPage, parseShopReviewPage, parseShopReviewSummary } from "../utils/pdpReviews";

export type CreateCustomerReviewInput = {
  productId: string;
  rating: number;
  title?: string;
  body?: string;
  displayName?: string;
  variantId?: string;
};

/** Returns the review's status: APPROVED (live now) or PENDING (checked by the team first). */
export async function createCustomerReview(
  input: CreateCustomerReviewInput,
  zoneCode?: string | null,
): Promise<{ status: string | null }> {
  const qs = storefrontContextQuery({ zoneCode });
  const data = await apiPost<{ status?: string } | undefined>(`/storefront/customer/reviews?${qs}`, {
    productId: input.productId,
    rating: input.rating,
    ...(input.title ? { title: input.title } : {}),
    ...(input.body ? { body: input.body } : {}),
    ...(input.displayName ? { displayName: input.displayName } : {}),
    ...(input.variantId ? { variantId: input.variantId } : {}),
  });
  return { status: data?.status ?? null };
}

type ReviewQuery = {
  sort: ReviewSort;
  verified?: boolean;
  rating?: number | null;
  offset?: number;
  limit?: number;
};

function reviewQuery(opts: ReviewQuery, market?: StorefrontContextInput | null): URLSearchParams {
  const params = new URLSearchParams(storefrontContextQuery(market ?? {}));
  params.set("sort", opts.sort);
  params.set("limit", String(opts.limit ?? 24));
  params.set("offset", String(opts.offset ?? 0));
  if (opts.verified) params.set("verified", "true");
  if (opts.rating) params.set("rating", String(opts.rating));
  return params;
}

/** A page of the reviews this market shows of every product, each with its product. */
export async function fetchShopReviews(opts: ReviewQuery, market?: StorefrontContextInput | null) {
  return parseShopReviewPage(
    await apiGet<unknown>(`/storefront/catalog/reviews?${reviewQuery(opts, market)}`, { skipAuth: true }),
  );
}

/**
 * The stars and counts over every product's reviews in this market. Null on a backend from before the
 * all-reviews page (a release puts the website and the backend live apart); any other failure throws.
 */
export async function fetchShopReviewSummary(market?: StorefrontContextInput | null) {
  try {
    return parseShopReviewSummary(
      await apiGet<unknown>(`/storefront/catalog/reviews/summary?${storefrontContextQuery(market ?? {})}`, {
        skipAuth: true,
      }),
    );
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null;
    throw error;
  }
}

/** A page of the published reviews this market shows, with filters and order. */
export async function fetchProductReviews(
  productId: string,
  opts: ReviewQuery,
  market?: StorefrontContextInput | null,
): Promise<StorefrontReviewPage> {
  const data = await apiGet<unknown>(
    `/storefront/catalog/products/${encodeURIComponent(productId)}/reviews?${reviewQuery(opts, market)}`,
  );
  return parseReviewPage(data);
}

/** Signed-in customers only. Marking twice is harmless. */
export async function markReviewHelpful(
  reviewId: string,
  on: boolean,
  market?: StorefrontContextInput | null,
): Promise<number | null> {
  const path = `/storefront/catalog/reviews/${encodeURIComponent(reviewId)}/helpful?${storefrontContextQuery(market ?? {})}`;
  const data = on
    ? await apiPost<{ helpfulCount?: number } | undefined>(path, {})
    : await apiDelete<{ helpfulCount?: number } | undefined>(path);
  return typeof data?.helpfulCount === "number" ? data.helpfulCount : null;
}

/** Signed-in customers only, once per review. 3 reports send it back to the team. */
export async function reportReview(
  reviewId: string,
  market?: StorefrontContextInput | null,
): Promise<void> {
  await apiPost(
    `/storefront/catalog/reviews/${encodeURIComponent(reviewId)}/report?${storefrontContextQuery(market ?? {})}`,
    {},
  );
}
