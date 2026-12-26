"use client";

import { useId, useState, type ReactNode } from "react";
import { ContentModal } from "@/components/ui/ContentModal";
import { Select } from "@/components/ui/select/Select";
import { SizedImage } from "@/components/ui/SizedImage";
import { toast } from "@/components/ui/Toaster";
import { toastApiError } from "@/lib/api/toastApiError";
import { intlLocale } from "@/lib/i18n/locales";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { stars } from "@/styles/landingChrome";
import { compositionEyebrow } from "@/styles/pdpChrome";
import * as c from "@/styles/pdpReviewsChrome";
import { useReviewActions } from "../hooks/useReviewActions";
import type { ReviewList } from "../hooks/useReviewList";
import { useReviewText } from "../hooks/useReviewText";
import { useReviewsCopy } from "../i18n/reviewsCopy";
import type {
  ReviewSort,
  StorefrontPublicReview,
  StorefrontReviewDisplay,
  StorefrontReviewSummary,
} from "../types/pdpReviews";
import { reviewDate, reviewStarsLabel } from "../utils/pdpReviews";
import { ReviewTranslationNote } from "./ReviewTranslationNote";

const SORTS: ReviewSort[] = ["useful", "newest", "rating_high", "rating_low"];

/**
 * Overall stats in the first column, the reviews in the other three, with filters, order and
 * "View more": the product page's reviews and the all-reviews page alike. The server decides
 * which reviews the market shows (Admin → Reviews → Settings); nothing here says where one
 * was written.
 */
export function ReviewBrowser<T extends StorefrontPublicReview>({
  list,
  summary,
  display,
  anchor,
  titleOf,
  about,
  onWrite,
}: {
  list: ReviewList<T>;
  summary: Omit<StorefrontReviewSummary, "productId">;
  display: StorefrontReviewDisplay;
  /** The section's id: a guest who signs in to vote comes back to it. */
  anchor: string;
  /** The name of a review's full view ("Review of …"). */
  titleOf: (review: T) => string;
  /** What the review is about, when the list is of more than one product. */
  about?: (review: T) => ReactNode;
  /** "Write a review", where there is one product to write about. */
  onWrite?: () => void;
}) {
  const t = useReviewsCopy();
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
  const [reading, setReading] = useState<T | null>(null);

  return (
    <>
      <div className={c.rvGrid}>
        <aside className={c.rvSummary} aria-label={t.overall}>
          <div className={c.rvAvg}>
            <span className={c.rvAvgNum}>
              {summary.averageRating.toFixed(1)}
            </span>
            <Stars rating={summary.averageRating} size="1rem" />
          </div>
          <p className={c.rvCount}>
            {t.count(summary.reviewCount)}
            {display.showVerifiedBadge &&
            summary.verifiedPurchaseCount > 0 ? (
              <>
                <br />
                {t.fromVerified(summary.verifiedPurchaseCount)}
              </>
            ) : null}
          </p>
          <div className={c.rvBars}>
            {([5, 4, 3, 2, 1] as const).map((n) => {
              const count = summary.ratingBreakdown[String(n) as "1"];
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
                      style={{ width: `${(count / summary.reviewCount) * 100}%` }}
                    />
                  </span>
                  <span className={c.rvBarN}>{count}</span>
                </button>
              );
            })}
          </div>
          {onWrite ? (
            <button type="button" className={c.rvBtn} onClick={onWrite}>
              {t.write}
            </button>
          ) : null}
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
                {t.all(summary.reviewCount)}
              </button>
              {display.showVerifiedBadge &&
              summary.verifiedPurchaseCount > 0 ? (
                <button
                  type="button"
                  className={`${c.rvChip} ${verifiedOnly ? c.rvChipOn : ""}`}
                  onClick={() => applyFilters({ verified: !verifiedOnly })}
                >
                  {t.verified(summary.verifiedPurchaseCount)}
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
                anchor={anchor}
                about={about?.(review)}
                onRead={() => setReading(review)}
              />
            ))}
          </div>

          {!visible.length && !loading ? (
            <p className="m-0 text-label text-[var(--ink-2)]">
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
      {reading ? (
        <ReadReview
          review={reading}
          title={titleOf(reading)}
          anchor={anchor}
          about={about?.(reading)}
          showBadge={display.showVerifiedBadge}
          showReply={display.showReplies}
          onClose={() => setReading(null)}
        />
      ) : null}
    </>
  );
}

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
 * guests are sent to sign in and come back to the reviews (`anchor`).
 */
function ReviewActions({ review, anchor }: { review: StorefrontPublicReview; anchor: string }) {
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
    anchor,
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

function ReviewCard({
  review,
  display,
  anchor,
  about,
  onRead,
}: {
  review: StorefrontPublicReview;
  display: StorefrontReviewDisplay;
  anchor: string;
  about?: ReactNode;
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
      {about}
      <Who
        review={review}
        showBadge={display.showVerifiedBadge}
      />
      <ReviewActions review={review} anchor={anchor} />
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
  title,
  anchor,
  about,
  showBadge,
  showReply,
  onClose,
}: {
  review: StorefrontPublicReview;
  title: string;
  anchor: string;
  about?: ReactNode;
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
      label={title}
      size="md"
      closeLabel={t.close}
      bare
    >
      <div aria-labelledby={titleId} className="px-6 pt-7 pe-16 pb-6">
        <p className={`${compositionEyebrow} m-0 mb-2.5`} id={titleId}>
          {title}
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
          {about}
          <Who review={review} showBadge={showBadge} />
          <div className="mt-2">
            <ReviewActions review={review} anchor={anchor} />
          </div>
        </div>
      </div>
    </ContentModal>
  );
}
