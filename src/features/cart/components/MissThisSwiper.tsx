"use client";

import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { railSourceOf } from "@/features/merchandising/hooks/useBagAddOns";
import { PromoPrice, promoPriceBelow } from "@/features/catalog/components/MarkdownPrice";
import { useCardOffers } from "@/features/promotions/hooks/useCardOffers";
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

export function CheckoutAddonRow({
  product,
  adding,
  onAdd,
  compact = false,
  disabled = false,
  promoPrice,
  recIndex,
}: {
  product: CatalogProduct;
  adding: boolean;
  onAdd: (product: CatalogProduct) => void;
  compact?: boolean;
  /** Shown but not addable (e.g. static items with no live SKU yet). */
  disabled?: boolean;
  /** Contract C5 (gap 37): the price after an automatic discount with no condition. */
  promoPrice?: number | null;
  /** Position in a tracked rail (`data-rec-index`): a click on the card is recorded for it. */
  recIndex?: number;
}) {
  const t = useShopCopy();
  const offerPrice = promoPriceBelow(product.price, promoPrice);
  const unavailableLabel = t("cart.addon.unavailable", { name: product.title });
  return (
    <article
      className={compact ? checkoutMissCard : checkoutAddon}
      data-addon=""
      data-rec-index={recIndex}
    >
      {product.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={checkoutAddonMedia} src={product.imageUrl} alt="" />
      ) : (
        <span
          className={checkoutAddonMedia}
          data-addon-ph=""
          aria-hidden="true"
        />
      )}
      {/* min-w-0: the text keeps to its column and never runs under the add button. */}
      <div className="min-w-0">
        <p className={checkoutAddonName}>{product.title}</p>
        <p className={checkoutAddonPrice}>
          {offerPrice != null && product.price != null ? (
            <PromoPrice price={product.price} promoPrice={offerPrice} markdown={product.markdown} currency={product.currency} />
          ) : (
            formatMoney(product.price ?? 0, product.currency)
          )}
        </p>
      </div>
      <button
        type="button"
        className={checkoutAddonAdd}
        disabled={adding || disabled}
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
        {compact ? (adding ? "…" : "+") : adding ? t("cart.addon.addingShort") : t("cart.addon.addShort")}
      </button>
    </article>
  );
}

export function MissThisSwiper({
  products,
  addingSlug,
  onAdd,
  canAdd,
  surface = "bag_add_ons",
}: {
  products: CatalogProduct[];
  addingSlug: string | null;
  onAdd: (product: CatalogProduct) => void;
  /** Omit to allow adding every product (cart page behaviour). */
  canAdd?: (product: CatalogProduct) => boolean;
  /** Analytics surface of the rail (item impressions and clicks, each with its rail source). */
  surface?: string;
}) {
  const t = useShopCopy();
  const cardOffer = useCardOffers(products.map((product) => product.id));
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
      aria-labelledby="checkout-miss-heading"
    >
      <div className={checkoutMissHead}>
        <h3 className={checkoutMissTitle} id="checkout-miss-heading">
          {t("cart.addon.title")}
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
            promoPrice={cardOffer(product.id).promoPrice}
            compact
          />
        ))}
      </div>
    </div>
  );
}

/**
 * The rail's place while its first answer loads (QA-70): the rail's own frame at its height
 * (101px at every width: title row and one row of cards), so nothing under it jumps when it lands.
 */
export function MissThisSlot() {
  return <div className={`${checkoutMiss} min-h-[101px]`} aria-hidden="true" data-testid="miss-this-slot" />;
}
