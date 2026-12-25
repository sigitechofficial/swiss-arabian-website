"use client";

import { ContentText, contentOr } from "@/lib/i18n/ContentLanguage";
import { useId } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { RailArrows } from "./RailArrows";
import {
  cardRail,
  eyebrow,
  headedStrip,
  headedStripControls,
  reviewBody,
  reviewCard,
  reviewFoot,
  reviewMark,
  reviewName,
  reviewProduct,
  reviewStars,
  reviewsHead,
  reviewsRating,
  reviewsSection,
  sectionTitle,
} from "@/styles/landingChrome";
import { ReviewTranslationNote } from "@/features/catalog/components/ReviewTranslationNote";
import { useReviewText } from "@/features/catalog/hooks/useReviewText";
import { rvMore, rvTranslated } from "@/styles/pdpReviewsChrome";
import { useDragStrip } from "@/lib/layout/dragScroll";
import { revealOnScroll } from "@/lib/motion/revealOnScroll";
import { pageContainer } from "@/styles/siteChrome";

export type LandingReviewItem = {
  id: string;
  body: string;
  /** The language of `body`; null = not certain, missing = the section's own. */
  language?: string | null;
  /** What the shopper wrote, when `body` is a translation of it. */
  original?: { body: string; language: string | null } | null;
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

/** A real review's words in their own language, marked when translated (as on the product page). */
function ReviewWords({
  body,
  language,
  original,
}: {
  body: string;
  language: string | null;
  original: { body: string; language: string | null } | null;
}) {
  const written = { body, language };
  const text = useReviewText(original ?? written, original ? written : null);
  return (
    <>
      <p className={reviewBody} {...text.attrs}>{text.body}</p>
      <ReviewTranslationNote text={text} className={rvTranslated} buttonClassName={rvMore} />
    </>
  );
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
  const [railRef, attachStrip] = useDragStrip<HTMLUListElement>();
  const t = useShopCopy();
  // Not set by the CMS (undefined): the house wording in the page's language.
  const eyebrowText = eyebrowProp === undefined ? t("landing.reviews.eyebrow") : eyebrowProp;
  const heading = headingProp === undefined ? t("landing.reviews.heading") : headingProp;
  const reviews =
    items?.slice(0, displayLimit).map((item) => ({
      id: item.id,
      body: item.body,
      language: item.language,
      original: item.original ?? null,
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
      <div className={`${pageContainer} ${headedStrip}`}>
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
        {/* A scrolling row: focusable so a keyboard can scroll it too. */}
        <ul
          className={cardRail}
          ref={attachStrip}
          data-reveal="row"
          role="list"
          aria-labelledby={titleId}
          tabIndex={0}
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
              {review.language === undefined ? (
                <p className={reviewBody}><ContentText>{review.body}</ContentText></p>
              ) : (
                <ReviewWords body={review.body} language={review.language} original={review.original} />
              )}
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
        <RailArrows
          railRef={railRef}
          previousLabel={t("landing.reviews.previous")}
          nextLabel={t("landing.reviews.next")}
          className={headedStripControls}
        />
      </div>
    </section>
  );
}
