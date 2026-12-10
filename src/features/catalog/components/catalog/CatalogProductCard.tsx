"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AddToBagButton } from "@/features/home/components/landing/AddToBagButton";
import { formatMoney } from "@/lib/format/money";
import { WishlistHeartButton } from "@/features/wishlist/components/WishlistHeartButton";
import { bottle } from "@/styles/landingChrome";
import {
  cardAction,
  cardAddSlot,
  cardBottle,
  cardImg,
  cardImgSwap,
  cardLink,
  cardMedia,
  cardMediaLink,
  cardMediaLinkSwap,
  cardMediaSwap,
  cardNameDense,
  cardNote,
  cardFewLeft,
  cardOfferLine,
  cardStockChip,
  cardPriceDense,
  cardTagStack,
  gridCard,
  withHoverPicture,
  productCard,
  relatedName,
  relatedPrice,
} from "@/styles/productCard";
import type { CatalogProduct } from "../../constants/catalogProducts";
import { useLoadedImages } from "../../hooks/useLoadedImages";
import { ProductCardTags } from "../ProductCardTags";
import { StockAlertButton } from "../pdp/StockAlertButton";
import { MediaImage } from "@/components/ui/MediaImage";
import { optimizedImageUrl } from "@/lib/images/optimizedImageUrl";
import { OfferLineMark } from "@/features/promotions/components/OfferLineMark";
import { MarkdownPrice, PromoPrice, promoPriceBelow } from "../MarkdownPrice";

export type CardImagePriority = "high" | "eager" | "lazy";

/** Grid cards are at most 268px wide (3 columns), half the screen at 2 columns. */
const CARD_IMAGE_SIZES = "(max-width: 1080px) 50vw, 268px";
/** CSS width the hover image is fetched for (2x of this on retina). */
const CARD_IMAGE_WIDTH = 320;

export function CatalogProductCard({
  product,
  action,
  hideAdd = false,
  addControl,
  note,
  promotionBadge,
  promotionLabel,
  promoPrice,
  dense = true,
  imagePriority = "lazy",
}: {
  /**
   * Cards in the first visible row: `"high"` for the likely LCP image,
   * `"eager"` for the rest of the row. Everything below stays lazy.
   */
  imagePriority?: CardImagePriority;
  product: CatalogProduct;
  /** Top-right control above the card link (e.g. the wishlist heart). */
  action?: ReactNode;
  /** Unsellable products keep the card but lose the add-to-bag pill. */
  hideAdd?: boolean;
  /** Replaces the add-to-bag control. The card layout stays the same. */
  addControl?: ReactNode;
  note?: string;
  promotionBadge?: string | null;
  promotionLabel?: string | null;
  /** Contract C5 (gap 37): the price after an automatic discount with no condition. */
  promoPrice?: number | null;
  /** Catalog grids use the tighter name/price scale. Related strips do not. */
  dense?: boolean;
}) {
  const t = useShopCopy();
  // Live catalog media 404s for some products, which would otherwise render a
  // broken-image icon and its alt text. Fall back to the same bottle
  // placeholder the card already uses when a product has no image at all.
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(product.imageUrl) && !imageFailed;

  // Only swap to the hover image once it has really loaded — a broken hover
  // URL would otherwise fade the bottle out onto a blank card. It is fetched
  // card-sized through the image optimiser, and only on hover-capable screens.
  const hoverCandidate = product.imageUrls?.[1];
  const hover =
    hoverCandidate && hoverCandidate !== product.imageUrl
      ? optimizedImageUrl(hoverCandidate, CARD_IMAGE_WIDTH)
      : null;
  const loadedImages = useLoadedImages([hover], { hoverOnly: true });
  const hasIngredientsHover = !imageFailed && Boolean(hover && loadedImages.has(hover));
  const waiting = product.price == null || product.isSellable === false || product.inStock === false;
  const offerPrice = promoPriceBelow(product.price, promoPrice);

  return (
    <li
      className={withHoverPicture(dense ? gridCard : productCard, hasIngredientsHover)}
      style={hasIngredientsHover ? ({ "--ingredients-bg": `url(${hover})` } as CSSProperties) : undefined}
    >
      <LocaleLink className={cardLink} href={`/products/${product.slug}`} aria-label={product.title} />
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
              sizes={CARD_IMAGE_SIZES}
              loading={imagePriority === "lazy" ? "lazy" : "eager"}
              fetchPriority={imagePriority === "high" ? "high" : undefined}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <span className={`${bottle} ${cardBottle}`} aria-hidden="true" />
          )}
        </LocaleLink>
      </div>
      <div className={cardAction}>{action ?? <WishlistHeartButton productId={product.id} productName={product.title} />}</div>
      {waiting ? (
        <div className={cardAddSlot}>
          <StockAlertButton product={product} appearance="card" />
        </div>
      ) : hideAdd ? null : (
        <div className={cardAddSlot}>{addControl ?? <AddToBagButton product={product} variant="product" />}</div>
      )}
      {/* Pills: in the photo's corner from tablets, under the photo on phones (cardTagStack). */}
      <div className={cardTagStack}>
        {waiting && product.price != null ? (
          <p className={cardStockChip}>
            <span>{t("cart.unavailable.OUT_OF_STOCK")}</span>
          </p>
        ) : null}
        <ProductCardTags badge={product.merchBadge} />
        {product.fewLeft && !waiting ? (
          <p className={cardFewLeft} data-few-left>
            <span>{t("pdp.fewLeft", { count: product.fewLeft })}</span>
          </p>
        ) : null}
      </div>
      <div>
        <p className={dense ? cardNameDense : relatedName}>{product.title}</p>
        <p className={dense ? cardPriceDense : relatedPrice}>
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
              {/* One line whenever it fits (UAE-G835); with very large text on a two-column card the
                  amount may go under the currency rather than push the page sideways (UAE-G873). */}
              <bdi dir="ltr" className="inline-block max-w-full">{formatMoney(product.price, product.currency)}</bdi>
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
        {note ? <p className={cardNote}>{note}</p> : null}
      </div>
    </li>
  );
}
