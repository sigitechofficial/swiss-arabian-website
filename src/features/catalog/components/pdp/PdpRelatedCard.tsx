"use client";

import { useState, type CSSProperties } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { AddToBagButton } from "@/features/home/components/landing/AddToBagButton";
import { formatMoney } from "@/lib/format/money";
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
} from "@/styles/productCard";
import type { CatalogProduct } from "../../constants/catalogProducts";
import { useLoadedImages } from "../../hooks/useLoadedImages";
import { hoverImageUrl } from "@/features/home/utils/stripImages";
import { ProductCardTags } from "../ProductCardTags";
import { MediaImage } from "@/components/ui/MediaImage";
import { MarkdownPrice, PromoPrice, promoPriceBelow } from "../MarkdownPrice";
import { OfferLineMark } from "@/features/promotions/components/OfferLineMark";

export function PdpRelatedCard({
  product,
  promotionBadge,
  promotionLabel,
  promoPrice,
}: {
  product: CatalogProduct;
  /** The offer line under the price (discovery `productBadges`), as on collection cards. */
  promotionBadge?: string | null;
  promotionLabel?: string | null;
  /** Contract C5 (gap 37): the price after an automatic discount with no condition. */
  promoPrice?: number | null;
}) {
  const t = useShopCopy();
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(product.imageUrl) && !imageFailed;

  // Card-sized via the optimiser, fetched when idle and only on hover-capable screens.
  const hover = hoverImageUrl(product);
  const loadedImages = useLoadedImages([hover], { hoverOnly: true });
  const hasIngredientsHover = !imageFailed && Boolean(hover && loadedImages.has(hover));
  const offerPrice = promoPriceBelow(product.price, promoPrice);
  const waiting = product.price == null || product.isSellable === false || product.inStock === false;

  return (
    <li
      className={withHoverPicture(productCard, hasIngredientsHover)}
      style={
        hasIngredientsHover ? ({ "--ingredients-bg": `url(${hover})` } as CSSProperties) : undefined
      }
    >
      <LocaleLink className={cardLink} href={`/products/${product.slug}`} aria-label={product.title} />
      <ProductCardTags badge={product.merchBadge} />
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
        <p className={relatedName}>{product.title}</p>
        <p className={relatedPrice}>
          {product.price == null ? (
            t("cart.unavailable.UNAVAILABLE")
          ) : offerPrice != null ? (
            <PromoPrice
              price={product.price}
              promoPrice={offerPrice}
              markdown={product.markdown}
              currency={product.currency}
              className="ms-[6px]"
            />
          ) : (
            <>
              {/* One unit: never broken between currency and amount (UAE-G835). */}
              <bdi dir="ltr" className="whitespace-nowrap">{formatMoney(product.price, product.currency)}</bdi>
              <MarkdownPrice markdown={product.markdown} currency={product.currency} className="ms-[6px]" />
            </>
          )}
        </p>
        {promotionBadge && !waiting ? (
          <p className={cardOfferLine} title={promotionLabel || undefined} data-card-offer-line>
            <OfferLineMark />
            <span dir="auto">{promotionBadge}</span>
          </p>
        ) : null}
      </div>
    </li>
  );
}
