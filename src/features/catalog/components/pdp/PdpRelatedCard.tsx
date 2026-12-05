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
  productCard,
  relatedName,
  relatedPrice,
} from "@/styles/productCard";
import type { CatalogProduct } from "../../constants/catalogProducts";
import { useLoadedImages } from "../../hooks/useLoadedImages";
import { hoverImageUrl } from "@/features/home/utils/stripImages";
import { ProductCardTags } from "../ProductCardTags";
import { MediaImage } from "@/components/ui/MediaImage";
import { MarkdownPrice } from "../MarkdownPrice";

export function PdpRelatedCard({
  product,
  collectionSlug,
}: {
  product: CatalogProduct;
  collectionSlug?: string;
}) {
  const t = useShopCopy();
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(product.imageUrl) && !imageFailed;

  // Card-sized via the optimiser, fetched when idle and only on hover-capable screens.
  const hover = hoverImageUrl(product);
  const loadedImages = useLoadedImages([hover], { hoverOnly: true });
  const hasIngredientsHover = !imageFailed && Boolean(hover && loadedImages.has(hover));

  return (
    <li
      className={productCard}
      style={
        hasIngredientsHover ? ({ "--ingredients-bg": `url(${hover})` } as CSSProperties) : undefined
      }
    >
      <LocaleLink className={cardLink} href={`/products/${product.slug}`} aria-label={product.title} />
      <ProductCardTags slug={product.slug} tags={product.tags ?? []} collectionSlug={collectionSlug} />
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
          {product.price == null ? t("cart.unavailable.UNAVAILABLE") : formatMoney(product.price, product.currency)}
          {product.price == null ? null : (
            <MarkdownPrice markdown={product.markdown} currency={product.currency} className="ms-[6px]" />
          )}
        </p>
      </div>
    </li>
  );
}
