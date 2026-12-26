"use client";

import { brandLinkEnabled } from "@/lib/brand/features";
import { LandingReviews } from "@/features/home/components/landing/LandingReviews";

export type CmsTestimonialsData = {
  heading?: string | null;
  summaryLabel?: string | null;
  displayLimit?: number;
  /** One row of reviews on a wide screen, or two. */
  rows?: number;
  /** The market shows reviews and the admin wants the link to all of them. */
  allReviewsLink?: boolean;
  items?: Array<{
    id?: string;
    body?: string;
    /** The language of `body`; null = not certain, missing = the section's own. */
    language?: string | null;
    /** What the shopper wrote, when `body` is a translation of it. */
    original?: { body: string; language: string | null } | null;
    reviewerName?: string;
    productLabel?: string | null;
    /** The product's page in this market; none: it is not sold here. */
    productSlug?: string | null;
    rating?: number;
    verifiedBuyer?: boolean;
  }>;
};

export function CmsTestimonials({ data }: { data: CmsTestimonialsData }) {
  const items = (data.items ?? [])
    .filter((item) => item.body?.trim() && item.reviewerName?.trim())
    .map((item, index) => ({
      id: item.id?.trim() || `rev-${index}`,
      body: item.body!.trim(),
      language: item.language,
      original: item.original,
      reviewerName: item.reviewerName!.trim(),
      productLabel: item.productLabel,
      productSlug: item.productSlug,
      rating: item.rating,
      verifiedBuyer: Boolean(item.verifiedBuyer),
    }));

  if (!items.length) return null;

  return (
    <LandingReviews
      heading={data.heading}
      summaryLabel={data.summaryLabel}
      items={items}
      displayLimit={data.displayLimit}
      rows={data.rows}
      allReviewsHref={data.allReviewsLink && brandLinkEnabled("/reviews") ? "/reviews" : null}
    />
  );
}
