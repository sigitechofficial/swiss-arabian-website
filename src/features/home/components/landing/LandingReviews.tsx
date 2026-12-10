"use client";

import { useId } from "react";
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
      product: [
        item.productLabel,
        item.verifiedBuyer ? t("landing.reviews.verified") : null,
      ]
        .filter(Boolean)
        .join(" · "),
      // A review without a rating shows no stars: never an invented five (UAE-G363).
      rating: typeof item.rating === "number" && item.rating > 0 ? item.rating : null,
    })) ??
    // Only real reviews (CMS / review data). Never placeholder testimonials.
    [];

  if (!reviews.length) return null;

  return (
    <section className={reviewsSection} id="reviews" aria-labelledby={titleId}>
      <div className={pageContainer}>
        <header className={reviewsHead}>
          {eyebrowText ? <p className={eyebrow}>{eyebrowText}</p> : null}
          <h2 className={sectionTitle} id={titleId}>
            {heading}
          </h2>
          {summaryLabel ? (
            <p className={reviewsRating}>
              <span>{summaryLabel}</span>
            </p>
          ) : null}
        </header>
        {/* A swipe row on phones: focusable so a keyboard can scroll it too. */}
        <ul className={reviewsGrid} role="list" aria-labelledby={titleId} tabIndex={0}>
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
              <p className={reviewBody}>{review.body}</p>
              <div className={reviewFoot}>
                <span className={reviewName}>{review.name}</span>
                {review.product ? (
                  <span className={reviewProduct}>{review.product}</span>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
