"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { ContentModal } from "@/components/ui/ContentModal";
import { Select } from "@/components/ui/select/Select";
import { intlLocale } from "@/lib/i18n/locales";
import { useId, useState } from "react";
import { SideSheet } from "@/components/ui/SideSheet";
import { toast } from "@/components/ui/Toaster";
import { toastApiError } from "@/lib/api/toastApiError";
import { useReviewsCopy } from "../i18n/reviewsCopy";
import { useReviewActions } from "../hooks/useReviewActions";
import { usePdpReviewList } from "../hooks/usePdpReviewList";
import { useReviewText } from "../hooks/useReviewText";
import { useWriteReview } from "../hooks/useWriteReview";
import type {
  ReviewSort,
  StorefrontPdpReviews,
  StorefrontPublicReview,
  StorefrontReviewDisplay,
} from "../types/pdpReviews";
import {
  DEFAULT_REVIEW_DISPLAY,
  reviewDate,
  reviewStarsLabel,
} from "../utils/pdpReviews";
import {
  compositionEyebrow,
  reviews as reviewsSection,
  reviewsCopy,
  reviewsHead,
  reviewsTitle,
} from "@/styles/pdpChrome";
import * as c from "@/styles/pdpReviewsChrome";
import { fld, fldFull } from "@/styles/checkoutChrome";
import { stars } from "@/styles/landingChrome";
import { ReviewTranslationNote } from "./ReviewTranslationNote";
import { pageContainer } from "@/styles/siteChrome";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { SizedImage } from "@/components/ui/SizedImage";

const FIRST_ROW = 3;
const NEXT_ROW = 4;
const SORTS: ReviewSort[] = ["useful", "newest", "rating_high", "rating_low"];

function Stars({ rating, size = "0.7rem" }: { rating: number; size?: string }) {
  const t = useReviewsCopy();
  return (
    <span
      className={stars}
      style={{ fontSize: size }}
      role="img"
      aria-label={t.rated(rating)}
    >
      {reviewStarsLabel(rating)}
    </span>
  );
}

function Who({
  review,
  showBadge,
}: {
  review: StorefrontPublicReview;
  showBadge: boolean;
}) {
  const t = useReviewsCopy();
  return (
    <div className={c.rvWho}>
      <bdi>{review.displayName ?? t.customer}</bdi>
      {showBadge && review.verifiedPurchase ? (
        <span className={c.rvVerified}>
          {/* A drawn tick: the "✓" character came out lopsided in the small circle. */}
          <span className={c.rvVerifiedDot} aria-hidden="true">
            <svg
              viewBox="0 0 10 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2.2 5.3l1.9 1.9 3.8-4.2" />
            </svg>
          </span>
          {t.verifiedBuyer}
        </span>
      ) : null}
    </div>
  );
}

/**
 * "Helpful" and "Report" under a review. Signed-in customers only (one vote each);
 * guests are sent to sign in and come back to the reviews.
 */
function ReviewActions({ review }: { review: StorefrontPublicReview }) {
  const t = useReviewsCopy();
  const {
    count,
    marked,
    reported,
    confirming,
    setConfirming,
    busy,
    toggleHelpful,
    sendReport,
  } = useReviewActions(review, {
    anchor: "pdp-reviews",
    onError: toastApiError,
    onReported: () => toast(t.reportThanks, "success"),
  });

  return (
    <div className={c.rvActions}>
      <button
        type="button"
        className={`${c.rvAction} ${marked ? c.rvActionOn : ""}`}
        aria-pressed={marked}
        disabled={busy}
        onClick={() => void toggleHelpful()}
      >
        {t.helpful}
        {count > 0 ? ` (${count})` : ""}
      </button>
      {reported ? (
        <span>{t.reported}</span>
      ) : confirming ? (
        <span className="inline-flex items-center gap-2">
          {t.reportAsk}
          <button
            type="button"
            className={`${c.rvAction} ${c.rvActionOn}`}
            disabled={busy}
            onClick={() => void sendReport()}
          >
            {t.yes}
          </button>
          <button
            type="button"
            className={c.rvAction}
            onClick={() => setConfirming(false)}
          >
            {t.no}
          </button>
        </span>
      ) : (
        <button
          type="button"
          className={c.rvAction}
          onClick={() => setConfirming(true)}
        >
          {t.report}
        </button>
      )}
    </div>
  );
}

/**
 * Product page reviews (Option C): overall stats in the first column, the most
 * useful reviews in the other three; "View more" adds rows of four. The server decides
 * which reviews the market shows (Admin → Reviews → Settings); nothing here says where
 * one was written.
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
  const display = reviews?.display ?? DEFAULT_REVIEW_DISPLAY;
  const reviewCount = summary?.reviewCount ?? 0;

  const list = usePdpReviewList(productId, reviews, {
    firstRow: FIRST_ROW,
    nextRow: NEXT_ROW,
  });
  const {
    sort,
    verifiedOnly,
    starFilter,
    total,
    shown,
    loading,
    applyFilters,
    viewMore,
    visible,
  } = list;
  const [reading, setReading] = useState<StorefrontPublicReview | null>(null);
  const [writing, setWriting] = useState(false);
  const breakdown = summary?.ratingBreakdown;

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

        {reviewCount === 0 ? (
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
          <div className={c.rvGrid}>
            <aside className={c.rvSummary} aria-label={t.overall}>
              <div className={c.rvAvg}>
                <span className={c.rvAvgNum}>
                  {summary!.averageRating.toFixed(1)}
                </span>
                <Stars rating={summary!.averageRating} size="1rem" />
              </div>
              <p className={c.rvCount}>
                {t.count(reviewCount)}
                {display.showVerifiedBadge &&
                summary!.verifiedPurchaseCount > 0 ? (
                  <>
                    <br />
                    {t.fromVerified(summary!.verifiedPurchaseCount)}
                  </>
                ) : null}
              </p>
              <div className={c.rvBars}>
                {([5, 4, 3, 2, 1] as const).map((n) => {
                  const count = breakdown?.[String(n) as "1"] ?? 0;
                  const on = starFilter === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      className={`${c.rvBar} ${on ? c.rvBarOn : ""}`}
                      disabled={count === 0}
                      aria-pressed={on}
                      aria-label={t.barLabel(n, count)}
                      onClick={() => applyFilters({ rating: on ? null : n })}
                    >
                      <span>{n} ★</span>
                      <span className={c.rvBarTrack}>
                        <span
                          className={c.rvBarFill}
                          style={{ width: `${(count / reviewCount) * 100}%` }}
                        />
                      </span>
                      <span className={c.rvBarN}>{count}</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                className={c.rvBtn}
                onClick={() => setWriting(true)}
              >
                {t.write}
              </button>
              <p className={c.rvNote}>
                {display.showVerifiedBadge ? t.verifiedNote : ""}
                {t.honestNote}
              </p>
            </aside>

            <div className={c.rvMain}>
              <div className={c.rvTools}>
                <div className={c.rvChips} role="group" aria-label={t.filter}>
                  <button
                    type="button"
                    className={`${c.rvChip} ${!verifiedOnly && starFilter === null ? c.rvChipOn : ""}`}
                    onClick={() =>
                      applyFilters({ verified: false, rating: null })
                    }
                  >
                    {t.all(reviewCount)}
                  </button>
                  {display.showVerifiedBadge &&
                  summary!.verifiedPurchaseCount > 0 ? (
                    <button
                      type="button"
                      className={`${c.rvChip} ${verifiedOnly ? c.rvChipOn : ""}`}
                      onClick={() => applyFilters({ verified: !verifiedOnly })}
                    >
                      {t.verified(summary!.verifiedPurchaseCount)}
                    </button>
                  ) : null}
                  {starFilter !== null ? (
                    <button
                      type="button"
                      className={`${c.rvChip} ${c.rvChipOn}`}
                      onClick={() => applyFilters({ rating: null })}
                      aria-label={t.removeStars(starFilter)}
                    >
                      {starFilter} ★ ✕
                    </button>
                  ) : null}
                </div>
                <Select
                  label={t.sort}
                  value={sort}
                  options={SORTS.map((value) => ({
                    value,
                    label: t.sorts[value],
                  }))}
                  onChange={(next) => applyFilters({ sort: next })}
                  className={c.rvSort}
                  triggerClassName={c.rvSortTrigger}
                />
              </div>

              <div className={c.rvCards}>
                {visible.map((review) => (
                  <ReviewCard
                    key={review.reviewId}
                    review={review}
                    display={display}
                    onRead={() => setReading(review)}
                  />
                ))}
              </div>

              {!visible.length && !loading ? (
                <p className="m-0 text-label text-[var(--ink-2,#5b5148)]">
                  {t.noMatch}
                </p>
              ) : null}

              <div className={c.rvFoot}>
                <p className={c.rvFootCount} aria-live="polite">
                  {loading
                    ? t.loading
                    : t.showing(Math.min(shown, total), total)}
                </p>
                {shown < total ? (
                  <button
                    type="button"
                    className={c.rvBtnLine}
                    disabled={loading}
                    onClick={() => void viewMore()}
                  >
                    {t.viewMore}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </div>

      {reading ? (
        <ReadReview
          review={reading}
          productTitle={productTitle}
          showBadge={display.showVerifiedBadge}
          showReply={display.showReplies}
          onClose={() => setReading(null)}
        />
      ) : null}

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

function ReviewCard({
  review,
  display,
  onRead,
}: {
  review: StorefrontPublicReview;
  display: StorefrontReviewDisplay;
  onRead: () => void;
}) {
  const t = useReviewsCopy();
  const timeZone = useMarketTimeZone();
  const text = useReviewText(review, review.translation);
  const long = (text.body?.length ?? 0) > 220;
  const hasReply = display.showReplies && review.reply;
  return (
    <article className={c.rvCard}>
      <div className={c.rvCardTop}>
        <Stars rating={review.rating} />
        <span className={c.rvDate}>
          {reviewDate(
            review.createdAt,
            intlLocale(t.locale),
            timeZone,
          )}
        </span>
      </div>
      {text.title ? (
        <p className={c.rvTitle} {...text.attrs}>
          {text.title}
        </p>
      ) : null}
      {text.body ? (
        <p className={c.rvBody} {...text.attrs}>
          {text.body}
        </p>
      ) : null}
      <ReviewTranslationNote
        text={text}
        className={c.rvTranslated}
        buttonClassName={c.rvMore}
      />
      {review.photos.length ? (
        <ReviewPhotoThumbs
          review={review}
          onOpen={onRead}
        />
      ) : null}
      {hasReply ? (
        <div className={c.rvReply}>
          <span className={c.rvReplyLabel}>{t.replied}</span>
          <span className={c.rvReplyText} dir="auto">
            {review.reply!.text}
          </span>
        </div>
      ) : null}
      {long || hasReply ? (
        <button
          type="button"
          className={c.rvMore}
          onClick={onRead}
        >
          {t.readMore}
        </button>
      ) : null}
      <Who
        review={review}
        showBadge={display.showVerifiedBadge}
      />
      <ReviewActions review={review} />
    </article>
  );
}

/** Up to 3 customer photos on a review card; the third shows "+N" when there are more. */
function ReviewPhotoThumbs({
  review,
  onOpen,
}: {
  review: StorefrontPublicReview;
  onOpen: () => void;
}) {
  const t = useReviewsCopy();
  const photos = review.photos;
  const shown = photos.slice(0, 3);
  const extra = photos.length - shown.length;
  return (
    <div
      className={c.rvPhotos}
      role="group"
      aria-label={t.openPhotos(photos.length)}
    >
      {shown.map((p, i) => (
        <button
          key={p.id}
          type="button"
          className={c.rvPhoto}
          onClick={onOpen}
          aria-label={t.photoOf(i + 1, photos.length)}
        >
          <SizedImage width={120} src={p.url} alt="" className={c.rvPhotoImg} loading="lazy" />
          {i === shown.length - 1 && extra > 0 ? (
            <span className={c.rvPhotoMore} aria-hidden>
              {t.morePhotos(extra)}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

function ReadReview({
  review,
  productTitle,
  showBadge,
  showReply,
  onClose,
}: {
  review: StorefrontPublicReview;
  productTitle: string;
  showBadge: boolean;
  showReply: boolean;
  onClose: () => void;
}) {
  const t = useReviewsCopy();
  const timeZone = useMarketTimeZone();
  const titleId = useId();
  const text = useReviewText(review, review.translation);
  return (
    // The site's one content modal (owner 2026-12-12): each brand's look, one behaviour.
    <ContentModal
      onClose={onClose}
      label={t.reviewOf(productTitle)}
      size="md"
      closeLabel={t.close}
      bare
    >
      <div aria-labelledby={titleId} className="px-6 pt-7 pe-16 pb-6">
        <p className={`${compositionEyebrow} m-0 mb-2.5`} id={titleId}>
          {t.reviewOf(productTitle)}
        </p>
        <div className="mb-2.5 flex items-center gap-3">
          <Stars rating={review.rating} size="0.85rem" />
          <span className={c.rvDate}>
            {reviewDate(review.createdAt, intlLocale(t.locale), timeZone)}
          </span>
        </div>
        {text.title ? (
          <h3 className="m-0 mb-2 text-body-lg font-semibold" {...text.attrs}>
            {text.title}
          </h3>
        ) : null}
        {text.body ? (
          <p className={c.rvDialogBody} {...text.attrs}>
            {text.body}
          </p>
        ) : null}
        <ReviewTranslationNote
          text={text}
          className={`${c.rvTranslated} mt-2`}
          buttonClassName={c.rvMore}
        />
        {review.photos.length ? (
          <div className={c.rvDialogPhotos}>
            {review.photos.map((p, i) => (
              <SizedImage
                width={480}
                key={p.id}
                src={p.url}
                alt={p.alt ?? t.photoOf(i + 1, review.photos.length)}
                className={c.rvDialogPhoto}
                loading="lazy"
              />
            ))}
          </div>
        ) : null}
        {showReply && review.reply ? (
          <div className={`${c.rvReply} mt-4 text-label`}>
            <span className={c.rvReplyLabel}>{t.replied}</span>
            <span className="block" dir="auto">
              {review.reply.text}
            </span>
          </div>
        ) : null}
        <div className="mt-4">
          <Who review={review} showBadge={showBadge} />
          <div className="mt-2">
            <ReviewActions review={review} />
          </div>
        </div>
      </div>
    </ContentModal>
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
