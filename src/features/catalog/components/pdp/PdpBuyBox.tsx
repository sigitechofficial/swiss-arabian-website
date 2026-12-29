"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { useRef, useState } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { EarnPreviewNote } from "@/features/loyalty/components/EarnPreviewNote";
import { useProductEarnPreview } from "@/features/loyalty/hooks/useEarnPreview";
import { OffersForYou } from "@/features/promotions/components/OffersForYou";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { stars } from "@/styles/landingChrome";
import {
  pdpChip,
  pdpChips,
  pdpDot,
  pdpFormat,
  pdpName,
  pdpNameRow,
  pdpPrice,
  pdpPriceReduced,
  pdpPanel,
  pdpPromise,
  pdpPromises,
  pdpRating,
} from "@/styles/pdpChrome";
import type { CartLine } from "@/stores/useCartStore";
import type { CatalogProduct } from "../../constants/catalogProducts";
import { canBuyNow, hasProductPrice } from "../../utils/productPrice";
import { noteDotColor } from "../../constants/productDetailContent";
import type { StorefrontPdpMetafields } from "../../types/pdpMetafields";
import type { StorefrontReviewSummary } from "../../types/pdpReviews";
import { buyBoxNoteChips } from "../../utils/pdpMetafields";
import { reviewStarsLabel } from "../../utils/pdpReviews";
import { PdpScentFamily } from "../PdpScentFamily";
import { PdpBuyBar } from "./PdpBuyBar";
import { DisplayPriceText } from "../MarkdownPrice";
import { PdpInstalments } from "./PdpInstalments";
import { PdpOtherBottles } from "./PdpOtherBottles";
import { PdpShareMenu } from "./PdpShare";
import { SaInStoreAvailability } from "@/features/stores/components/SaInStoreAvailability";
import { cutoffParts, useMinutesToCutoff } from "../../hooks/useOrderCutoff";
import type { StorefrontOrderCutoff } from "../../types/pdpShipping";

type PdpBuyBoxProps = {
  product: CatalogProduct;
  formatLabel: string;
  description: string | null;
  reviewSummary: StorefrontReviewSummary | null | undefined;
  showReviewRating: boolean;
  metafields: StorefrontPdpMetafields | null | undefined;
  daysLine: string | null;
  /** "Orders leave on Sunday, 3 January", while closed days hold orders back (ST-16). */
  leavesLine?: string | null;
  thresholdLine: string | null;
  /** The return promise from the market's after-sales policy (D128); null: none. */
  returnLine?: string | null;
  /** The market delivery's same-day dispatch cut-off (UAE-G105); null = none. */
  orderCutoff?: StorefrontOrderCutoff | null;
  zoneCode: string;
  cartLine: CartLine | undefined;
  /** The product's first family code from the backend (null: no "same family" picker). */
  familyCode: string | null;
  /** The product's own collection: its other scents are listed under the buy row. */
  collection?: { slug: string; name: string } | null;
  /** Canonical product address and share image; no share row without it. */
  share?: { url: string; image?: string | null } | null;
};

export function PdpBuyBox({
  product,
  formatLabel,
  reviewSummary,
  showReviewRating,
  metafields,
  daysLine,
  leavesLine = null,
  thresholdLine,
  returnLine = null,
  orderCutoff,
  zoneCode,
  cartLine,
  familyCode,
  collection = null,
  share,
}: PdpBuyBoxProps) {
  const t = useShopCopy();
  const [offersOpen, setOffersOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const offerOpenerRef = useRef<HTMLElement | null>(null);
  // A product that can't be bought now promises no delivery (UAE-G846: a sold-out PDP said
  // "Delivered in 1-2 days").
  const buyable = canBuyNow(product);
  // Same-day dispatch cut-off of the market's delivery, counted live (UAE-G105).
  const cutoffMinutes = useMinutesToCutoff(buyable ? orderCutoff : null);
  const cutoffLine = cutoffMinutes == null ? null : orderCutoffLine(cutoffMinutes, t);
  // This shopper's unit price (list, markdown, automatic discount: the one rule, D56). The price,
  // the instalments and the points preview all read it, so none names a price the bag won't charge.
  const displayPrice = useProductDisplayPrice(product);
  const earnPreview = useProductEarnPreview({
    unitPrice: displayPrice && !displayPrice.pending ? displayPrice.now : null,
    quantity: cartLine?.quantity ?? quantity,
  });

  const chips = buyBoxNoteChips(metafields);

  return (
    <div className={pdpPanel}>
      <div className={pdpNameRow}>
        <h1 className={pdpName} id="product-name">
          {titleWords(product.title)}
        </h1>
        {share ? <PdpShareMenu url={share.url} title={product.title} image={share.image} /> : null}
      </div>
      {/* An empty line would still take its row and gap under the name. */}
      {formatLabel.trim() ? <p className={pdpFormat}>{formatLabel}</p> : null}
      {showReviewRating && reviewSummary ? (
        <a className={pdpRating} href="#pdp-reviews">
          <span className={`${stars} text-caption tracking-[0.08em]`} aria-hidden="true">
            {reviewStarsLabel(reviewSummary.averageRating)}
          </span>
          <span>
            <strong>{reviewSummary.averageRating.toFixed(1)}</strong>
            {` · `}
            <span className="underline underline-offset-[3px]">
              {t("reviews.count", { count: reviewSummary.reviewCount })}
            </span>
          </span>
        </a>
      ) : null}

      {chips.length ? (
        <ul className={pdpChips} role="list" aria-label={t("pdp.buyBox.notes")}>
          {chips.map((chip) => (
            <li className={pdpChip} key={chip}>
              <span className={pdpDot} aria-hidden="true" style={{ backgroundColor: noteDotColor(chip) }} />
              {chip}
            </li>
          ))}
        </ul>
      ) : null}

      <p className={pdpPrice}>
        {/* This shopper's price: list, markdown and automatic discount by the one rule (D56). */}
        {displayPrice ? (
          <DisplayPriceText price={displayPrice} className={pdpPriceReduced} nowClassName="" />
        ) : (
          t("cart.unavailable.UNAVAILABLE")
        )}
      </p>
      {product.fewLeft && hasProductPrice(product) && product.isSellable !== false ? (
        // The market's real stock at or under its own number (UAE-G103): a fact, never a timer.
        <p className="m-0 mt-1 text-body-sm font-semibold text-copper" data-few-left>
          {t("pdp.fewLeft", { count: product.fewLeft })}
        </p>
      ) : null}

      <PdpOtherBottles productId={product.id} zoneCode={zoneCode} />
      {/* Instalments split what the bag will charge, not the list price. Pay-later lines sit right
          above the buy row, the delivery promises right under it (owner 2026-12-17). */}
      {displayPrice && !displayPrice.pending && displayPrice.now > 0 ? (
        <PdpInstalments price={displayPrice.now} currency={displayPrice.currency} />
      ) : null}
      <PdpBuyBar product={product} cartLine={cartLine} onQuantityChange={setQuantity} />
      {(buyable && daysLine) || thresholdLine || cutoffLine || returnLine ? (
        <ul className={pdpPromises} role="list">
          {cutoffLine ? (
            <li className={pdpPromise} data-order-cutoff>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <circle cx="10" cy="10" r="7" />
                <path d="M10 6v4l2.5 2" />
              </svg>
              <span>{cutoffLine}</span>
            </li>
          ) : null}
          {buyable && daysLine ? (
            <li className={pdpPromise}>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M2.5 13.5v-8h9v8zM11.5 8h3.2l2.8 3v2.5h-2" />
                <circle cx="6" cy="14.8" r="1.7" />
                <circle cx="14" cy="14.8" r="1.7" />
              </svg>
              <span>
                {daysLine}
                {leavesLine ? <span className="block" data-leaves-on>{leavesLine}</span> : null}
              </span>
            </li>
          ) : null}
          {thresholdLine ? (
            <li className={pdpPromise}>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M10 2.8 3.5 5.5v4.2c0 4 2.8 6.6 6.5 7.5 3.7-.9 6.5-3.5 6.5-7.5V5.5z" />
                <path d="M7.2 10l2 2 3.6-4" />
              </svg>
              <span>{thresholdLine}</span>
            </li>
          ) : null}
          {returnLine ? (
            <li className={pdpPromise} data-return-promise>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M4 8h9a3.5 3.5 0 0 1 0 7H8" />
                <path d="M7 5 4 8l3 3" />
              </svg>
              <span>{returnLine}</span>
            </li>
          ) : null}
        </ul>
      ) : null}
      {/* No offers on a product that can't be bought right now (gap 32). Under the buy row, so
          "Add to bag" shows as soon as the page opens (owner 2026-12-16; QA-78 had them above it). */}
      {buyable ? (
        <OffersForYou
          product={product}
          quantity={quantity}
          open={offersOpen}
          onOpenChange={setOffersOpen}
          openerRef={offerOpenerRef}
        />
      ) : null}
      <EarnPreviewNote preview={earnPreview.preview} />
      <SaInStoreAvailability sku={product.sku} zoneCode={zoneCode} />
      <PdpScentFamily current={product} collection={collection} familyCode={familyCode} zoneCode={zoneCode} />
    </div>
  );
}

/** "Order within 2 h 15 min for dispatch today." (UAE-G105). */
function orderCutoffLine(minutesLeft: number, t: ReturnType<typeof useShopCopy>): string {
  const { hours, minutes } = cutoffParts(minutesLeft);
  const time = !hours
    ? t("pdp.shipping.cutoffMinutes", { minutes: String(minutes) })
    : !minutes
      ? t("pdp.shipping.cutoffHours", { hours: String(hours) })
      : t("pdp.shipping.cutoffHoursMinutes", { hours: String(hours), minutes: String(minutes) });
  return t("pdp.shipping.cutoff", { time });
}
