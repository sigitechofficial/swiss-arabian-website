"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { intlLocale } from "@/lib/i18n/locales";
import { withLocalePrefix } from "@/lib/i18n/localePath";
import { useLocaleConfig } from "@/lib/i18n/ShopLocaleProvider";
import Link from "next/link";
import { toast } from "@/components/ui/Toaster";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import type { ReviewRequestProduct } from "../api/reviewRequests.service";
import { useReviewRequest, useReviewRequestCard } from "../hooks/useReviewRequest";
import { compositionEyebrow } from "@/styles/pdpChrome";
import * as c from "@/styles/pdpReviewsChrome";
import { pageContainer } from "@/styles/siteChrome";
import { useReviewsCopy } from "@/features/catalog/i18n/reviewsCopy";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { formatMarketDate } from "@/lib/format/marketDate";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { SizedImage } from "@/components/ui/SizedImage";
import { tileGround, photoCorner } from "@/styles/productCard";


/**
 * From the review request email: every product of the order on one page.
 * A star tapped in the email arrives pre-selected (?p=productId&r=5).
 * No sign-in — the link is the proof of purchase. ?unsubscribe=1 stops the emails.
 * Logic: `useReviewRequest` / `useReviewRequestCard` (shared with other brands).
 */
export function ReviewRequestPageView({ token }: { token: string }) {
  const t = useReviewsCopy();
  const pageTitle = useShopCopy()("pages.review.title");
  const dateLocale = intlLocale(t.locale);
  const timeZone = useMarketTimeZone();
  const request = useReviewRequest(token, {
    onUnsubscribeFailed: () => toast(t.unsubscribeFailed, "error"),
  });
  const { data, products, wantsUnsubscribe, unsubscribed } = request;

  return (
    <div className="bg-[var(--cream,#faf6ee)] py-14">
      <div className={`${pageContainer} max-w-[760px]!`}>
        {wantsUnsubscribe ? (
          <div className="mb-6 rounded-lg border border-[#e6dccb] bg-[#fffdf8] px-5 py-4 text-label">
            {unsubscribed ? t.unsubscribed : t.unsubscribing}
          </div>
        ) : null}
        {/* Every state has the page's heading (UAE-G941): the thanks below once the order is read. */}
        {data ? null : <h1 className="sr-only">{pageTitle}</h1>}
        {request.isLoading ? <p className="text-body-sm">{t.loading}</p> : null}
        {request.errorKind ? (
          <div className={c.rvEmpty}>
            {request.errorKind === "notFound"
              ? t.notFound
              : t.failed}
          </div>
        ) : null}
        {data ? (
          <>
            <p className={`${compositionEyebrow} m-0`}>{t.order(data.orderNumber)}</p>
            <h1 className="mt-2 mb-2 font-[family-name:var(--font-display)] text-[clamp(1.6rem,3vw,2.3rem)] leading-[1.1] font-light">
              {data.firstName ? t.thanks(data.firstName) : t.thanksOrder}
            </h1>
            <p className="mt-0 mb-8 text-body-sm leading-[1.6] text-[var(--ink-2,#5b5148)]">
              {data.expired
                ? t.expired
                : t.rateIntro}
            </p>
            <div className="grid gap-4">
              {products.map((p) => (
                <ProductReviewCard
                  key={p.productId}
                  token={token}
                  product={p}
                  displayName={data.displayName}
                  disabled={data.expired}
                  initialRating={request.initialRatingFor(p.productId)}
                  onDone={request.refetch}
                />
              ))}
            </div>
            <p className="mt-8 text-center text-caption text-[var(--ink-2,#5b5148)]">
              {t.linkUntil(formatMarketDate(data.expiresAt, dateLocale, timeZone, { day: "numeric", month: "short", year: "numeric" }))}{" "}
              {!data.unsubscribed && !unsubscribed ? (
                <button
                  type="button"
                  className="cursor-pointer border-0 bg-transparent p-0 text-caption underline underline-offset-2"
                  onClick={() => void request.unsubscribe()}
                >
                  {t.stopEmails}
                </button>
              ) : (
                t.noEmailsShort
              )}
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}

function ProductReviewCard({
  token,
  product,
  displayName,
  disabled,
  initialRating,
  onDone,
}: {
  token: string;
  product: ReviewRequestProduct;
  displayName: string;
  disabled: boolean;
  initialRating: number;
  onDone: () => void;
}) {
  const localeConfig = useLocaleConfig();
  const t = useReviewsCopy();
  const form = useReviewRequestCard({ token, product, displayName, initialRating, onDone });
  const { rating, setRating, title, setTitle, body, setBody, name, setName, saving } = form;
  const image = resolveCatalogImageUrl(product.image ?? undefined);

  async function post() {
    const outcome = await form.submit();
    if (outcome === "needsRating") toast(t.chooseRating, "info");
    else if (outcome === "already") toast(t.alreadyShort, "error");
    else if (outcome === "failed") toast(t.postFailed, "error");
  }

  const result = form.posted ? (form.posted === "live" ? t.thanksLive : t.thanksPending) : null;
  const done = form.done;
  return (
    <article className="rounded-lg border border-[#e6dccb] bg-[#fffdf8] p-5">
      <div className="flex items-center gap-4">
        {image ? (
          <span className={`${tileGround} grid size-20 flex-none place-items-center overflow-hidden ${photoCorner} bg-white`}>
            <SizedImage width={80} src={image} alt="" className="size-full object-contain" />
          </span>
        ) : null}
        <div className="min-w-0">
          {product.slug ? (
            <Link href={withLocalePrefix(`/products/${product.slug}`, t.locale, localeConfig)} className="text-label tracking-[0.08em] uppercase">
              {titleWords(product.name)}
            </Link>
          ) : (
            <span className="text-label tracking-[0.08em]">{titleWords(product.name)}</span>
          )}
          {done ? (
            <p className="m-0 mt-1 text-caption text-[#2e6b3f]">
              {result ?? (product.review?.status === "APPROVED" ? t.doneLive : t.donePending)}
            </p>
          ) : null}
        </div>
      </div>
      {!done && !disabled ? (
        <div className="mt-4 grid gap-3">
          <div className={c.rvPick} role="radiogroup" aria-label={t.ratingFor(product.name)}>
            {[1, 2, 3, 4, 5].map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={rating === v}
                aria-label={t.starsOf(v, t.ratings[v])}
                className={`${c.rvPickStar} ${rating >= v ? c.rvPickStarOn : c.rvPickStarOff}`}
                onClick={() => setRating(v)}
              >
                ★
              </button>
            ))}
            <span className={c.rvPickLabel}>{t.ratings[rating] ?? ""}</span>
          </div>
          {rating > 0 ? (
            <>
              <input
                className="min-h-11 rounded-lg border border-[var(--line,#d9ccb4)] bg-transparent px-3.5 text-body-sm"
                placeholder={t.titleOptional}
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <textarea
                className="min-h-28 rounded-lg border border-[var(--line,#d9ccb4)] bg-transparent px-3.5 py-2.5 text-body-sm leading-[1.6]"
                placeholder={t.bodyOptional}
                maxLength={2000}
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              <label className="grid gap-1 text-caption text-[var(--ink-2,#5b5148)]">
                {t.shownAsName}
                <input
                  className="min-h-11 rounded-lg border border-[var(--line,#d9ccb4)] bg-transparent px-3.5 text-body-sm text-[var(--ink,#241f1b)]"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <button type="button" className={`${c.rvBtn} max-w-[260px]`} disabled={saving} onClick={() => void post()}>
                {saving ? t.posting : t.post}
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
