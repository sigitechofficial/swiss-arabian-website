"use client";

import { ContentText, contentOr } from "@/lib/i18n/ContentLanguage";
import { useId, type CSSProperties } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  eyebrow,
  reviewBody,
  reviewCard,
  reviewFoot,
  reviewMark,
  reviewName,
  reviewProduct,
  reviewStars,
  reviewsGrid,
  reviewsHead,
  reviewsRating,
  reviewsSection,
  sectionTitle,
} from "@/styles/landingChrome";
import { revealOnScroll } from "@/lib/motion/revealOnScroll";
import { pageContainer } from "@/styles/siteChrome";

export type LandingReviewItem = {
  id: string;
  body: string;
  reviewerName: string;
  productLabel?: string | null;
  rating?: number;
  verifiedBuyer?: boolean;
};

export type LandingReviewsProps = {
  eyebrowText?: string | null;
  heading?: string | null;
  summaryLabel?: string | null;
  items?: LandingReviewItem[];
  displayLimit?: number;
};

function stars(rating: number) {
  const n = Math.min(5, Math.max(1, Math.round(rating)));
  return "★".repeat(n);
}

export function LandingReviews({
  eyebrowText: eyebrowProp,
  heading: headingProp,
  summaryLabel,
  items,
  displayLimit = 6,
}: LandingReviewsProps = {}) {
  // One id per section instance: a page may show the same section twice (UAE-G880).
  const titleId = useId();
  const t = useShopCopy();
  // Not set by the CMS (undefined): the house wording in the page's language.
  const eyebrowText = eyebrowProp === undefined ? t("landing.reviews.eyebrow") : eyebrowProp;
  const heading = headingProp === undefined ? t("landing.reviews.heading") : headingProp;
  const reviews =
    items?.slice(0, displayLimit).map((item) => ({
      id: item.id,
      body: item.body,
      name: item.reviewerName,
      // The product the CMS names, and the shop's own "verified buyer": each in its own language (B18-1).
      productLabel: item.productLabel?.trim() || null,
      verified: Boolean(item.verifiedBuyer),
      // A review without a rating shows no stars: never an invented five (UAE-G363).
      rating: typeof item.rating === "number" && item.rating > 0 ? item.rating : null,
    })) ??
    // Only real reviews (CMS / review data). Never placeholder testimonials.
    [];

  if (!reviews.length) return null;

  return (
    <section ref={revealOnScroll} className={reviewsSection} id="reviews" aria-labelledby={titleId}>
      <div className={pageContainer}>
        <header className={reviewsHead} data-reveal>
          {eyebrowText ? <p className={eyebrow}>{contentOr(eyebrowProp, eyebrowText)}</p> : null}
          <h2 className={sectionTitle} id={titleId}>
            {contentOr(headingProp, heading)}
          </h2>
          {summaryLabel ? (
            <p className={reviewsRating}>
              <span>{summaryLabel}</span>
            </p>
          ) : null}
        </header>
        {/* A swipe row on phones: focusable so a keyboard can scroll it too. */}
        <ul
          className={reviewsGrid}
          data-reveal="row"
          role="list"
          aria-labelledby={titleId}
          tabIndex={0}
          style={{ "--review-cols": reviewColumns(reviews.length) } as CSSProperties}
        >
          {reviews.map((review) => (
            <li className={reviewCard} key={review.id}>
              <span className={reviewMark} aria-hidden="true">
                ”
              </span>
              {review.rating !== null ? (
                <span
                  className={reviewStars}
                  role="img"
                  aria-label={t("landing.reviews.rated", { rating: review.rating })}
                >
                  {stars(review.rating)}
                </span>
              ) : null}
              <p className={reviewBody}><ContentText>{review.body}</ContentText></p>
              <div className={reviewFoot}>
                <span className={reviewName}><ContentText>{review.name}</ContentText></span>
                {review.productLabel || review.verified ? (
                  <span className={reviewProduct}>
                    {review.productLabel ? <ContentText>{review.productLabel}</ContentText> : null}
                    {review.productLabel && review.verified ? " · " : null}
                    {review.verified ? t("landing.reviews.verified") : null}
                  </span>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * Desktop columns for `count` review cards, so no card is left alone on the last row (Azure dev,
 * 2026-12-11: 4 reviews in 3 fixed columns left one orphan card). Up to 4 cards share one row;
 * more use 3 columns, or 4 when 3 would leave a single card (7, 10, ...).
 */
export function reviewColumns(count: number): number {
  if (count <= 4) return Math.max(1, count);
  return count % 3 === 1 ? 4 : 3;
}
