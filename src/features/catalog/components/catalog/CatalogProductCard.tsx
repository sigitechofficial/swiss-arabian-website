"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { CardScent } from "@/features/home/components/landing/CardScent";
import { useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AddToBagButton } from "@/features/home/components/landing/AddToBagButton";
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
  cardName,
  cardNote,
  cardOfferLine,
  cardStockChip,
  cardPrice,
  cardText,
  cardTextNoScent,
  cardTagStack,
  gridCardText,
  gridRowCard,
  withHoverPicture,
  railTagStack,
  stripCard,
  cardOfferTagEnd,
  cardRibbon,
  cardRibbonEnd,
  cardTags,
} from "@/styles/productCard";
import type { OfferCardCorner, OfferCardStyle } from "@/features/promotions/types/discovery";
import type { ProductSummary } from "../../types/product";
import { useLoadedImages } from "../../hooks/useLoadedImages";
import { ProductCardTags } from "../ProductCardTags";
import { StockAlertButton } from "../pdp/StockAlertButton";
import { MediaImage } from "@/components/ui/MediaImage";
import { hoverImageUrl, STRIP_IMAGE_SIZES } from "@/features/home/utils/stripImages";
import { OfferLineMark } from "@/features/promotions/components/OfferLineMark";
import { CardCorner } from "@/features/catalog/components/CardCorner";
import { ShopperPrice } from "../ShopperPrice";
import { CardBottles } from "../CardBottles";
import { CardFactsLine } from "../CardFactsLine";
import type { CardBottlesChoice } from "../../hooks/useCardBottles";

export type CardImagePriority = "high" | "eager" | "lazy";

/** Grid cards are at most 268px wide (3 columns), half the screen at 2 columns. */
const CARD_IMAGE_SIZES = "(max-width: 1080px) 50vw, 268px";

/**
 * The shop's one product card: homepage rails, collections, search, the product page's rows and the
 * wishlist (owner, 2026-12-25; there were four, each with its own text sizes and missing parts). Change
 * it here and it changes everywhere; `rail` only sets its width in a sideways rail.
 * A scent sold in several bottles offers them (CardBottles), except where the card stands for one
 * exact product: a control of its own, or nothing to add.
 */
export function CatalogProductCard(props: Omit<ComponentProps<typeof BottleCard>, "sizes" | "bottles">) {
  const { product, action, addControl, hideAdd } = props;
  return (
    <CardBottles product={product} enabled={!action && !addControl && !hideAdd}>
      {(shown, sizes, bottles) =>
        shown.id === product.id ? (
          <BottleCard {...props} sizes={sizes} bottles={bottles} />
        ) : (
          // The offer line was worked out for the listed bottle, not this one.
          <BottleCard {...props} product={shown} sizes={sizes} bottles={bottles} promotionBadge={null} promotionPercent={null} />
        )
      }
    </CardBottles>
  );
}

function BottleCard({
  product,
  action,
  hideAdd = false,
  addControl,
  note,
  promotionBadge,
  promotionLabel,
  promotionPercent,
  promotionStyle = "LINE",
  promotionCorner = "START",
  rail = false,
  reserveScent = true,
  imagePriority = "lazy",
  sizes,
  bottles,
}: {
  /** The scent's bottles to choose from, under the price. */
  sizes?: ReactNode;
  /** The same choice for the phone's line above the Add button. */
  bottles: CardBottlesChoice;
  /**
   * Cards in the first visible row: `"high"` for the likely LCP image,
   * `"eager"` for the rest of the row. Everything below stays lazy.
   */
  imagePriority?: CardImagePriority;
  product: ProductSummary;
  /** Top-right control above the card link (e.g. the wishlist heart). */
  action?: ReactNode;
  /** Unsellable products keep the card but lose the add-to-bag pill. */
  hideAdd?: boolean;
  /** Replaces the add-to-bag control. The card layout stays the same. */
  addControl?: ReactNode;
  note?: string;
  promotionBadge?: string | null;
  promotionLabel?: string | null;
  promotionPercent?: number | null;
  /** Where the offer shows (admin "On product cards"): the line under the price, a tag or a ribbon on the photo. */
  promotionStyle?: OfferCardStyle;
  /** The photo corner for a tag or ribbon (admin "Corner"). */
  promotionCorner?: OfferCardCorner;
  /** In a sideways rail: whole cards and a peek of the next. */
  rail?: boolean;
  /** A rail's cards all keep the scent line, empty where a product has none; false when none of them has one. */
  reserveScent?: boolean;
}) {
  const t = useShopCopy();
  // "50% off" on this very price is in the photo's corner (CardCorner): said once.
  const cornerPercent = useProductDisplayPrice(product)?.promoPercent ?? null;
  const inCorner = cornerPercent != null && cornerPercent === promotionPercent;
  // Live catalog media 404s for some products, which would otherwise render a
  // broken-image icon and its alt text. Fall back to the same bottle
  // placeholder the card already uses when a product has no image at all.
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const imageFailed = failedImage != null && failedImage === product.imageUrl;
  const showImage = Boolean(product.imageUrl) && !imageFailed;

  // Only swap to the hover image once it has really loaded — a broken hover
  // URL would otherwise fade the bottle out onto a blank card. It is fetched
  // card-sized through the image optimiser, and only on hover-capable screens.
  const hover = hoverImageUrl(product);
  const loadedImages = useLoadedImages([hover], { hoverOnly: true });
  const hasIngredientsHover = !imageFailed && Boolean(hover && loadedImages.has(hover));
  const waiting = product.price == null || product.isSellable === false || product.inStock === false;
  // On the photo (a tag or a ribbon) the words are short: "20% off" when the offer names a
  // percentage, else its own line. Never when the corner already says it, or while out of stock.
  const photoOffer =
    promotionStyle !== "LINE" && promotionBadge && !waiting && !inCorner
      ? promotionPercent != null
        ? t("promo.percentOff", { percent: String(promotionPercent) })
        : promotionBadge
      : null;
  return (
    <li
      className={withHoverPicture(rail ? stripCard : gridRowCard, hasIngredientsHover)}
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
              sizes={rail ? STRIP_IMAGE_SIZES : CARD_IMAGE_SIZES}
              loading={imagePriority === "lazy" ? "lazy" : "eager"}
              fetchPriority={imagePriority === "high" ? "high" : undefined}
              onError={() => setFailedImage(product.imageUrl ?? null)}
            />
          ) : (
            <span className={`${bottle} ${cardBottle}`} aria-hidden="true" />
          )}
        </LocaleLink>
        {photoOffer && promotionStyle === "RIBBON" ? (
          <span
            className={promotionCorner === "END" ? cardRibbonEnd : cardRibbon}
            title={promotionLabel || undefined}
            data-card-offer-ribbon
          >
            <bdi>{photoOffer}</bdi>
          </span>
        ) : null}
      </div>
      <CardCorner
        product={product}
        heart={action}
        tagged={Boolean(product.merchBadge)}
        rail={rail}
      />
      {waiting ? (
        <div className={cardAddSlot}>
          <StockAlertButton product={product} appearance="card" />
        </div>
      ) : hideAdd ? null : (
        <div className={cardAddSlot}>{addControl ?? <AddToBagButton key={product.id} product={product} />}</div>
      )}
      <CardFactsLine product={product} bottles={bottles} />
      {/* Pills: in the photo's corner from tablets, under the photo on phones (cardTagStack). */}
      <div className={rail ? railTagStack : cardTagStack}>
        {waiting && product.price != null ? (
          <p className={cardStockChip}>
            <span>{t("cart.unavailable.OUT_OF_STOCK")}</span>
          </p>
        ) : null}
        <ProductCardTags badge={product.merchBadge} />
        {photoOffer && promotionStyle === "TAG" && promotionCorner === "START" ? (
          <p className={cardTags} title={promotionLabel || undefined} data-card-offer-tag>
            <span dir="auto">{photoOffer}</span>
          </p>
        ) : null}
      </div>
      {photoOffer && promotionStyle === "TAG" && promotionCorner === "END" ? (
        <div className={cardOfferTagEnd}>
          <p className={cardTags} title={promotionLabel || undefined} data-card-offer-tag>
            <span dir="auto">{photoOffer}</span>
          </p>
        </div>
      ) : null}
      <div className={`${reserveScent ? cardText : cardTextNoScent} ${rail ? "" : gridCardText}`}>
        {/* The scent's main families and the stars above the name (owner, 2026-12-18 and 2026-12-29). */}
        <CardScent codes={product.fragranceFamilyCodes} rating={product.rating} keepLine={rail && reserveScent} />
        <div>
          <p className={cardName}>{titleWords(product.title)}</p>
          <p className={cardPrice}>
            {/* One line whenever it fits (UAE-G835); with very large text on a two-column card the
                amount may go under the currency rather than push the page sideways (UAE-G873). The
                price is this shopper's (list, markdown and automatic discount by the one rule, D56). */}
            <ShopperPrice
              product={product}
              unavailable={t("cart.unavailable.UNAVAILABLE")}
              nowClassName="inline-block max-w-full"
              showPercent={false}
            />
          </p>
          {sizes}
          {promotionBadge && !waiting && !inCorner && promotionStyle === "LINE" ? (
            <p className={cardOfferLine} title={promotionLabel || undefined} data-card-offer-line>
              <OfferLineMark />
              <span dir="auto">{promotionBadge}</span>
            </p>
          ) : null}
          {note ? <p className={cardNote} data-card-note>{note}</p> : null}
        </div>
      </div>
    </li>
  );
}
