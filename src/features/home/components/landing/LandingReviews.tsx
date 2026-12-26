"use client";

import { ContentText, contentOr } from "@/lib/i18n/ContentLanguage";
import { useId } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { titleWords } from "@/lib/i18n/wordCase";
import { RailArrows } from "./RailArrows";
import {
  reviewRail,
  headedStrip,
  headedStripControls,
  linkUnderline,
  productsBandHead,
  reviewBody,
  reviewCard,
  reviewFoot,
  reviewMark,
  reviewName,
  reviewProduct,
  reviewRailTwo,
  reviewStars,
  reviewVerified,
  reviewWho,
  reviewsAll,
  reviewsRating,
  reviewsSection,
  sectionTitle,
  sectionTitleFlush,
} from "@/styles/landingChrome";
import { ReviewTranslationNote } from "@/features/catalog/components/ReviewTranslationNote";
import { useReviewText } from "@/features/catalog/hooks/useReviewText";
import { rvBtnLine, rvMore, rvTranslated } from "@/styles/pdpReviewsChrome";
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
  /** The product's page; without one its name is plain text. */
  productSlug?: string | null;
  rating?: number;
  verifiedBuyer?: boolean;
};

export type LandingReviewsProps = {
  heading?: string | null;
  summaryLabel?: string | null;
  items?: LandingReviewItem[];
  displayLimit?: number;
  /** Rows on a wide screen, once there are more reviews than one row holds. */
  rows?: number;
  /** The page with every review: a link beside the heading, or a button under two rows. */
  allReviewsHref?: string | null;
};

/** What one row shows on a laptop: fewer than this need no second row. */
const ONE_ROW = 4;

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
  heading: headingProp,
  summaryLabel,
  items,
  displayLimit = 6,
  rows = 1,
  allReviewsHref,
}: LandingReviewsProps = {}) {
  // One id per section instance: a page may show the same section twice (UAE-G880).
  const titleId = useId();
  const [railRef, attachStrip] = useDragStrip<HTMLUListElement>();
  const t = useShopCopy();
  // Not set by the CMS (undefined): the house wording in the page's language.
  const heading = headingProp === undefined ? t("landing.reviews.heading") : headingProp;
  const reviews =
    items?.slice(0, displayLimit).map((item) => ({
      id: item.id,
      body: item.body,
      language: item.language,
      original: item.original ?? null,
      name: item.reviewerName,
      // The product the CMS names, and the shop's own "verified buyer": each in its own language (B18-1).
      productLabel: item.productLabel?.trim() ? titleWords(item.productLabel.trim()) : null,
      productSlug: item.productSlug?.trim() || null,
      verified: Boolean(item.verifiedBuyer),
      // A review without a rating shows no stars: never an invented five (UAE-G363).
      rating: typeof item.rating === "number" && item.rating > 0 ? item.rating : null,
    })) ??
    // Only real reviews (CMS / review data). Never placeholder testimonials.
    [];

  if (!reviews.length) return null;
  const twoRows = rows === 2 && reviews.length > ONE_ROW;
  const namesProducts = reviews.some((review) => review.productLabel);

  return (
    <section ref={revealOnScroll} className={reviewsSection} id="reviews" aria-labelledby={titleId}>
      <div className={`${pageContainer} ${headedStrip}`}>
        <header className={productsBandHead} data-reveal>
          <div>
            <h2 className={`${sectionTitle} ${sectionTitleFlush}`} id={titleId}>
              {contentOr(headingProp, heading)}
            </h2>
            {summaryLabel ? (
              <p className={reviewsRating}>
                <span>{summaryLabel}</span>
              </p>
            ) : null}
          </div>
          {allReviewsHref && !twoRows ? (
            <LocaleLink
              className={`${linkUnderline} shrink-0 whitespace-nowrap`}
              href={allReviewsHref}
              id={`${titleId}-all`}
              aria-labelledby={`${titleId}-all ${titleId}`}
            >
              {t("landing.viewAll")}
            </LocaleLink>
          ) : null}
        </header>
        {/* A scrolling row: focusable so a keyboard can scroll it too. */}
        <ul
          className={twoRows ? reviewRailTwo : reviewRail}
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
                <span className={reviewWho}>
                  <span className={reviewName}><ContentText>{review.name}</ContentText></span>
                  {review.verified ? (
                    <span className={reviewVerified}>{t("landing.reviews.verified")}</span>
                  ) : null}
                </span>
                {namesProducts ? (
                  <span className={reviewProduct}>
                    {review.productLabel && review.productSlug ? (
                      <LocaleLink className="hover:underline" href={`/products/${review.productSlug}`}>
                        <ContentText>{review.productLabel}</ContentText>
                      </LocaleLink>
                    ) : review.productLabel ? (
                      <ContentText>{review.productLabel}</ContentText>
                    ) : null}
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
        {allReviewsHref && twoRows ? (
          <div className={reviewsAll}>
            <LocaleLink className={rvBtnLine} href={allReviewsHref}>
              {t("reviews.viewMore")}
            </LocaleLink>
          </div>
        ) : null}
      </div>
    </section>
  );
}
