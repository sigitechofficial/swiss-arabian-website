"use client";

import { CardScent } from "@/features/home/components/landing/CardScent";
import { useState, type CSSProperties } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { AddToBagButton } from "@/features/home/components/landing/AddToBagButton";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { bottle } from "@/styles/landingChrome";
import {
  cardAddSlot,
  cardBottle,
  cardImg,
  cardImgSwap,
  cardLink,
  cardMedia,
  cardMediaLink,
  cardMediaLinkSwap,
  cardMediaSwap,
  withHoverPicture,
  cardOfferLine,
  productCard,
  relatedName,
  relatedPrice,
  cardTagStack,
} from "@/styles/productCard";
import type { CatalogProduct } from "../../constants/catalogProducts";
import { useLoadedImages } from "../../hooks/useLoadedImages";
import { hoverImageUrl } from "@/features/home/utils/stripImages";
import { MediaImage } from "@/components/ui/MediaImage";
import { CardCorner } from "@/features/catalog/components/CardCorner";
import { ProductCardTags } from "@/features/catalog/components/ProductCardTags";
import { ShopperPrice } from "../ShopperPrice";
import { OfferLineMark } from "@/features/promotions/components/OfferLineMark";

export function PdpRelatedCard({
  product,
  promotionBadge,
  promotionLabel,
  promotionPercent,
}: {
  product: CatalogProduct;
  /** The offer line under the price (discovery `productBadges`), as on collection cards. */
  promotionBadge?: string | null;
  promotionLabel?: string | null;
  promotionPercent?: number | null;
}) {
  const t = useShopCopy();
  // "50% off" on this very price is in the photo's corner (CardCorner): said once.
  const cornerPercent = useProductDisplayPrice(product)?.promoPercent ?? null;
  const inCorner = cornerPercent != null && cornerPercent === promotionPercent;
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(product.imageUrl) && !imageFailed;

  // Card-sized via the optimiser, fetched when idle and only on hover-capable screens.
  const hover = hoverImageUrl(product);
  const loadedImages = useLoadedImages([hover], { hoverOnly: true });
  const hasIngredientsHover = !imageFailed && Boolean(hover && loadedImages.has(hover));
  const waiting = product.price == null || product.isSellable === false || product.inStock === false;

  return (
    <li
      className={withHoverPicture(productCard, hasIngredientsHover)}
      style={
        hasIngredientsHover ? ({ "--ingredients-bg": `url(${hover})` } as CSSProperties) : undefined
      }
    >
      <LocaleLink className={cardLink} href={`/products/${product.slug}`} aria-label={product.title} />
      <div className={cardTagStack}>
        <ProductCardTags badge={product.merchBadge} />
      </div>
      <CardCorner product={product} tagged={Boolean(product.merchBadge)} />
      <div className={hasIngredientsHover ? `${cardMedia} ${cardMediaSwap}` : cardMedia}>
        <LocaleLink
          className={hasIngredientsHover ? cardMediaLinkSwap : cardMediaLink}
          href={`/products/${product.slug}`}
          tabIndex={-1}
          aria-hidden="true"
        >
          {showImage ? (
            <MediaImage
              className={hasIngredientsHover ? cardImgSwap : cardImg}
              src={product.imageUrl as string}
              alt={product.title}
              width={600}
              height={600}
              loading="lazy"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <span className={`${bottle} ${cardBottle}`} aria-hidden="true" />
          )}
        </LocaleLink>
      </div>
      <div className={cardAddSlot}>
        <AddToBagButton product={product} variant="product" />
      </div>
      <div>
        {/* The scent's two main notes above the name, as on the homepage cards (owner 2026-12-18); the
            line is kept for a product without any, so a row's names and prices stay level. */}
        <CardScent codes={product.fragranceFamilyCodes} reserve />
        <p className={relatedName}>{product.title}</p>
        <p className={relatedPrice}>
          {/* One unit: never broken between currency and amount (UAE-G835); this shopper's price (D56). */}
          <ShopperPrice product={product} unavailable={t("cart.unavailable.UNAVAILABLE")} showPercent={false} />
        </p>
        {promotionBadge && !waiting && !inCorner ? (
          <p className={cardOfferLine} title={promotionLabel || undefined} data-card-offer-line>
            <OfferLineMark />
            <span dir="auto">{promotionBadge}</span>
          </p>
        ) : null}
      </div>
    </li>
  );
}
