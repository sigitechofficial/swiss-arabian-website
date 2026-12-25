"use client";

import { useId } from "react";
import { titleWords } from "@/lib/i18n/wordCase";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { railSourceOf } from "@/features/merchandising/hooks/useBagAddOns";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import { AddIcon } from "@/components/ui/AddIcon";
import { SkeletonBlock, SkeletonLine } from "@/components/ui/Skeleton";
import { roundAdd } from "@/styles/cartChrome";
import { useRecommendationTracking } from "@/lib/analytics/useRecommendationTracking";
import {
  checkoutAddon,
  checkoutAddonAdd,
  checkoutAddonMedia,
  checkoutAddonName,
  checkoutAddonPrice,
  checkoutMiss,
  checkoutMissCard,
  checkoutMissHead,
  checkoutMissList,
  checkoutMissTitle,
} from "@/styles/checkoutChrome";
import { SizedImage } from "@/components/ui/SizedImage";

export function CheckoutAddonRow({
  product,
  adding,
  onAdd,
  compact = false,
  disabled = false,
  recIndex,
}: {
  product: CatalogProduct;
  adding: boolean;
  onAdd: (product: CatalogProduct) => void;
  compact?: boolean;
  /** Shown but not addable (e.g. static items with no live SKU yet). */
  disabled?: boolean;
  /** Position in a tracked rail (`data-rec-index`): a click on the card is recorded for it. */
  recIndex?: number;
}) {
  const t = useShopCopy();
  const unavailableLabel = t("cart.addon.unavailable", { name: product.title });
  return (
    <article
      className={compact ? checkoutMissCard : checkoutAddon}
      data-addon=""
      data-rec-index={recIndex}
    >
      {product.imageUrl ? (
        <span className={checkoutAddonMedia}>
          <SizedImage width={44} src={product.imageUrl} alt="" />
        </span>
      ) : (
        <span
          className={checkoutAddonMedia}
          data-addon-ph=""
          aria-hidden="true"
        />
      )}
      {/* min-w-0: the text keeps to its column and never runs under the add button. */}
      <div className="min-w-0">
        <p className={checkoutAddonName}>{titleWords(product.title)}</p>
        <p className={checkoutAddonPrice}>
          {/* This shopper's price (D56); no price reads nothing, never "0.00". */}
          <ShopperPrice product={product} nowClassName="" />
        </p>
      </div>
      <button
        type="button"
        className={compact ? roundAdd : checkoutAddonAdd}
        disabled={adding || disabled}
        aria-busy={adding || undefined}
        onClick={() => onAdd(product)}
        title={disabled ? unavailableLabel : undefined}
        aria-label={
          disabled
            ? unavailableLabel
            : adding
              ? t("cart.addon.adding", { name: product.title })
              : t("cart.addon.add", { name: product.title })
        }
      >
        {compact ? <AddIcon busy={adding} /> : adding ? t("cart.addon.addingShort") : t("cart.addon.addShort")}
      </button>
    </article>
  );
}

export function MissThisSwiper({
  products,
  title,
  addingSlug,
  onAdd,
  canAdd,
  surface = "bag_add_ons",
}: {
  products: CatalogProduct[];
  /** One of the market's own rows (its title from the admin); without it, "Don't miss this". */
  title?: string;
  addingSlug: string | null;
  onAdd: (product: CatalogProduct) => void;
  /** Omit to allow adding every product (cart page behaviour). */
  canAdd?: (product: CatalogProduct) => boolean;
  /** Analytics surface of the rail (item impressions and clicks, each with its rail source). */
  surface?: string;
}) {
  const t = useShopCopy();
  const headingId = useId();
  const tracked = products.map((product) => ({
    id: product.id,
    variantId: product.variantId,
    sku: product.sku,
    slug: product.slug,
    railSource: railSourceOf(product),
  }));
  const { ref, onClickCapture } = useRecommendationTracking<HTMLDivElement>(surface, tracked);
  return (
    <div
      ref={ref}
      onClickCapture={onClickCapture}
      className={checkoutMiss}
      aria-labelledby={headingId}
    >
      <div className={checkoutMissHead}>
        <h3 className={checkoutMissTitle} id={headingId}>
          {title ? <bdi>{titleWords(title)}</bdi> : t("cart.addon.title")}
        </h3>
      </div>
      <div className={checkoutMissList}>
        {products.map((product, index) => (
          <CheckoutAddonRow
            key={product.id}
            recIndex={index}
            product={product}
            adding={addingSlug === product.slug}
            onAdd={onAdd}
            disabled={canAdd ? !canAdd(product) : false}
            compact
          />
        ))}
      </div>
    </div>
  );
}

/**
 * The rail's place while its first answer loads (QA-70): the rail's own frame at its height
 * (86px at every width: title row and one row of cards), so nothing under it jumps when it lands.
 * Drawn as grey cards: left blank, the page looked broken while it loaded (owner, 2026-12-17).
 */
export function MissThisSlot() {
  return (
    <div className={`${checkoutMiss} min-h-[86px]`} aria-hidden="true" data-testid="miss-this-slot">
      <div className={checkoutMissHead}>
        <SkeletonLine className="w-32 text-caption" />
      </div>
      <div className={`${checkoutMissList} overflow-hidden!`}>
        {[0, 1, 2, 3].map((card) => (
          <div key={card} className={checkoutMissCard}>
            <SkeletonBlock className="size-9" />
            <span className="grid gap-1.5">
              <SkeletonLine className="w-full text-caption" />
              <SkeletonLine className="w-1/2 text-caption" />
            </span>
            <SkeletonBlock className="size-8 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
