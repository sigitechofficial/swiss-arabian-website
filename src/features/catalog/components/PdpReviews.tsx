"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { useState } from "react";
import { SideSheet } from "@/components/ui/SideSheet";
import { useReviewsCopy } from "../i18n/reviewsCopy";
import { usePdpReviewList } from "../hooks/usePdpReviewList";
import { useWriteReview } from "../hooks/useWriteReview";
import type { StorefrontPdpReviews } from "../types/pdpReviews";
import { DEFAULT_REVIEW_DISPLAY } from "../utils/pdpReviews";
import {
  compositionEyebrow,
  reviews as reviewsSection,
  reviewsCopy,
  reviewsHead,
  reviewsTitle,
} from "@/styles/pdpChrome";
import * as c from "@/styles/pdpReviewsChrome";
import { fld, fldFull } from "@/styles/checkoutChrome";
import { ReviewBrowser } from "./ReviewBrowser";
import { pageContainer } from "@/styles/siteChrome";
import { SizedImage } from "@/components/ui/SizedImage";

const FIRST_ROW = 3;
const NEXT_ROW = 4;

/**
 * Product page reviews (Option C): the shared `ReviewBrowser` of this product's reviews, most
 * useful first; "View more" adds rows of four.
 */
export function PdpReviews({
  productId,
  productTitle,
  productImage,
  variantId,
  reviews,
}: {
  productId: string;
  productTitle: string;
  productImage?: string | null;
  variantId?: string;
  reviews: StorefrontPdpReviews | null | undefined;
}) {
  const t = useReviewsCopy();
  const summary = reviews?.summary;
  const list = usePdpReviewList(productId, reviews, {
    firstRow: FIRST_ROW,
    nextRow: NEXT_ROW,
  });
  const [writing, setWriting] = useState(false);

  return (
    <section
      className={reviewsSection}
      id="pdp-reviews"
      aria-labelledby="pdp-reviews-heading"
    >
      <div className={pageContainer}>
        <header className={reviewsHead}>
          <div className={reviewsCopy}>
            {/* Not a heading: SEO keeps headings to the product's own content (audit p12). */}
            <p className={reviewsTitle} id="pdp-reviews-heading">
              {t.eyebrow}
            </p>
          </div>
        </header>

        {!summary?.reviewCount ? (
          <div className={c.rvEmpty}>
            <p className="m-0 mb-4">{t.none}</p>
            <button
              type="button"
              className={c.rvBtnLine}
              onClick={() => setWriting(true)}
            >
              {t.writeFirst}
            </button>
          </div>
        ) : (
          <ReviewBrowser
            list={list}
            summary={summary}
            display={reviews?.display ?? DEFAULT_REVIEW_DISPLAY}
            anchor="pdp-reviews"
            titleOf={() => t.reviewOf(productTitle)}
            onWrite={() => setWriting(true)}
          />
        )}
      </div>

      <WriteReviewPanel
        open={writing}
        onClose={() => setWriting(false)}
        productId={productId}
        productTitle={productTitle}
        productImage={productImage}
        variantId={variantId}
      />
    </section>
  );
}

function WriteReviewPanel({
  open,
  onClose,
  productId,
  productTitle,
  productImage,
  variantId,
}: {
  open: boolean;
  onClose: () => void;
  productId: string;
  productTitle: string;
  productImage?: string | null;
  variantId?: string;
}) {
  const {
    t,
    form,
    rating,
    bodyLength,
    setRating,
    submit,
    submitting,
    canWrite,
  } = useWriteReview({
    open,
    onClose,
    productId,
    variantId,
    anchor: "pdp-reviews",
  });

  return (
    <SideSheet open={canWrite} onClose={onClose} label={t.write}>
      <form className={c.rvPanel} noValidate onSubmit={submit}>
        <div className={c.rvPanelHead}>
          {productImage ? (
            <SizedImage
              width={64}
              src={productImage}
              alt=""
              className="size-16 flex-none bg-white object-cover"
            />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className={`${compositionEyebrow} m-0`}>{t.write}</p>
            <p className={c.rvPanelTitle}>{titleWords(productTitle)}</p>
          </div>
          <button
            type="button"
            className="cursor-pointer border-0 bg-transparent text-title-lg leading-none text-[var(--ink-2,#5b5148)]"
            onClick={onClose}
            aria-label={t.close}
          >
            ×
          </button>
        </div>
        <div className={c.rvPanelBody}>
          <div className={fld}>
            <span>{t.yourRating}</span>
            <div
              className={c.rvPick}
              role="radiogroup"
              aria-label={t.yourRating}
            >
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={t.starsOf(value, t.ratings[value])}
                  className={`${c.rvPickStar} ${rating >= value ? c.rvPickStarOn : c.rvPickStarOff}`}
                  onClick={() => setRating(value)}
                >
                  ★
                </button>
              ))}
              <span className={c.rvPickLabel}>{t.ratings[rating] ?? ""}</span>
            </div>
          </div>
          <label className={fld}>
            <span>{t.titleOptional}</span>
            <input
              type="text"
              placeholder={t.titleExample}
              {...form.register("title")}
            />
          </label>
          <label className={fldFull}>
            <span>{t.yourReview}</span>
            <textarea
              rows={5}
              placeholder={t.bodyHint}
              aria-invalid={Boolean(form.formState.errors.body)}
              {...form.register("body")}
            />
            <span className={c.rvHint}>
              <span>{form.formState.errors.body?.message ?? t.minChars}</span>
              <span>{bodyLength} / 2,000</span>
            </span>
          </label>
          <label className={fld}>
            <span>{t.shownAs}</span>
            <input
              type="text"
              autoComplete="name"
              aria-invalid={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            <span className={c.rvSmall}>
              {form.formState.errors.name?.message ?? t.nameHint}
            </span>
          </label>
          <label className="flex items-start gap-2.5 text-caption leading-[1.55] text-[var(--ink-2,#5b5148)]">
            <input
              type="checkbox"
              className="mt-0.5 accent-copper"
              {...form.register("honest")}
            />
            <span>{t.honest}</span>
          </label>
          {form.formState.errors.honest ? (
            <span className={c.rvErr}>
              {form.formState.errors.honest.message}
            </span>
          ) : null}
          <button className={c.rvBtn} type="submit" disabled={submitting}>
            {submitting ? t.posting : t.post}
          </button>
          <p className={c.rvSmall}>{t.panelNote}</p>
        </div>
      </form>
    </SideSheet>
  );
}
