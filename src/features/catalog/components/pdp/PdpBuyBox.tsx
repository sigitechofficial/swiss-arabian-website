"use client";

import { useRef, useState } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { formatMoney } from "@/lib/format/money";
import { EarnPreviewNote } from "@/features/loyalty/components/EarnPreviewNote";
import { useProductEarnPreview } from "@/features/loyalty/hooks/useEarnPreview";
import { OffersForYou } from "@/features/promotions/components/OffersForYou";
import { stars } from "@/styles/landingChrome";
import {
  pdpChip,
  pdpChips,
  pdpDot,
  pdpFormat,
  pdpName,
  pdpPanel,
  pdpPromise,
  pdpPromises,
  pdpRating,
} from "@/styles/pdpChrome";
import type { CartLine } from "@/stores/useCartStore";
import type { CatalogProduct } from "../../constants/catalogProducts";
import { hasProductPrice } from "../../utils/productPrice";
import { noteDotColor } from "../../constants/productDetailContent";
import type { StorefrontPdpMetafields } from "../../types/pdpMetafields";
import type { StorefrontReviewSummary } from "../../types/pdpReviews";
import { familyChips, pyramidNoteChips } from "../../utils/pdpMetafields";
import { reviewStarsLabel } from "../../utils/pdpReviews";
import { PdpScentFamily } from "../PdpScentFamily";
import { PdpBuyBar } from "./PdpBuyBar";
import { PdpInstalments } from "./PdpInstalments";
import { PdpOtherBottles } from "./PdpOtherBottles";
import { PdpShare } from "./PdpShare";
import { SaInStoreAvailability } from "@/features/stores/components/SaInStoreAvailability";

type PdpBuyBoxProps = {
  product: CatalogProduct;
  formatLabel: string;
  description: string | null;
  reviewSummary: StorefrontReviewSummary | null | undefined;
  showReviewRating: boolean;
  metafields: StorefrontPdpMetafields | null | undefined;
  daysLine: string | null;
  thresholdLine: string | null;
  zoneCode: string;
  cartLine: CartLine | undefined;
  scentFallback: CatalogProduct[];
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
  thresholdLine,
  zoneCode,
  cartLine,
  scentFallback,
  share,
}: PdpBuyBoxProps) {
  const t = useShopCopy();
  const [offersOpen, setOffersOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const offerOpenerRef = useRef<HTMLElement | null>(null);
  const earnPreview = useProductEarnPreview({
    unitPrice: product.price,
    quantity: cartLine?.quantity ?? quantity,
  });

  const family = familyChips(metafields);
  const pyramidNotes = pyramidNoteChips(metafields);
  const chips = pyramidNotes.length
    ? pyramidNotes
    : family.length
      ? family
      : (product.subtitle ?? "")
          .split("·")
          .map((part) => part.trim())
          .filter(Boolean)
          .slice(0, 3);
  const familyCode = family[0]?.toLowerCase().replace(/[^a-z0-9]+/g, "") || null;

  return (
    <div className={pdpPanel}>
      <h1 className={pdpName} id="product-name">
        {product.title}
      </h1>
      <p className={pdpFormat}>{formatLabel}</p>
      {showReviewRating && reviewSummary ? (
        <a className={pdpRating} href="#pdp-reviews">
          <span className={`${stars} text-[0.78rem] tracking-[0.08em]`} aria-hidden="true">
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

      <p className="m-0 text-[1.75rem] font-semibold tracking-[-0.01em] text-[#2a201a]">
        {hasProductPrice(product) ? formatMoney(product.price, product.currency) : t("cart.unavailable.UNAVAILABLE")}
      </p>
      {hasProductPrice(product) && product.price > 0 ? (
        <PdpInstalments price={product.price} currency={product.currency} />
      ) : null}

      {product.fewLeft && hasProductPrice(product) && product.isSellable !== false ? (
        // The market's real stock at or under its own number (UAE-G103): a fact, never a timer.
        <p className="m-0 mt-1 text-[0.9rem] font-semibold text-copper" data-few-left>
          {t("pdp.fewLeft", { count: product.fewLeft })}
        </p>
      ) : null}

      <EarnPreviewNote preview={earnPreview.preview} />

      {daysLine || thresholdLine ? (
        <ul className={pdpPromises} role="list">
          {daysLine ? (
            <li className={pdpPromise}>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M2.5 13.5v-8h9v8zM11.5 8h3.2l2.8 3v2.5h-2" />
                <circle cx="6" cy="14.8" r="1.7" />
                <circle cx="14" cy="14.8" r="1.7" />
              </svg>
              <span>{daysLine}</span>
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
        </ul>
      ) : null}

      <PdpOtherBottles productId={product.id} zoneCode={zoneCode} />
      <PdpBuyBar product={product} cartLine={cartLine} onQuantityChange={setQuantity} />
      <SaInStoreAvailability sku={product.sku} zoneCode={zoneCode} />
      {share ? <PdpShare url={share.url} title={product.title} image={share.image} /> : null}
      <PdpScentFamily current={product} familyCode={familyCode} zoneCode={zoneCode} fallback={scentFallback} />
      <OffersForYou
        product={product}
        quantity={quantity}
        open={offersOpen}
        onOpenChange={setOffersOpen}
        openerRef={offerOpenerRef}
      />
    </div>
  );
}
