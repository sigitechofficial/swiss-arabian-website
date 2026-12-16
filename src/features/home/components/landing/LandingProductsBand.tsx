"use client";

import { contentOr } from "@/lib/i18n/ContentLanguage";
import { type CSSProperties, type ReactNode, useId, useRef } from "react";
import { scrollStrip } from "@/lib/layout/stripScroll";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useLoadedImages } from "@/features/catalog/hooks/useLoadedImages";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useHomeCollectionProducts } from "../../hooks/useHomeCollectionProducts";
import { HomeStripSkeleton } from "./HomeStripSkeleton";
import { CardCorner } from "@/features/catalog/components/CardCorner";
import { ProductCardTags } from "@/features/catalog/components/ProductCardTags";
import { WishlistStatusScope } from "@/features/wishlist/components/WishlistStatusScope";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import { AddToBagButton } from "./AddToBagButton";
import { CardScent } from "./CardScent";
import { StockAlertButton } from "@/features/catalog/components/pdp/StockAlertButton";
import { MediaImage } from "@/components/ui/MediaImage";
import { hoverImageUrl, STRIP_IMAGE_SIZES } from "../../utils/stripImages";
import {
  cardAddSlot,
  cardBottle,
  cardImg,
  cardImgSwap,
  cardLink,
  cardMedia,
  cardMediaInset,
  cardMediaLink,
  cardMediaLinkSwap,
  cardMediaSwap,
  withHoverPicture,
  cardName,
  cardPrice,
  productStrip,
  stripCard,
  railTagStack,
} from "@/styles/productCard";
import {
  arrowOutline,
  bottle,
  linkUnderline,
  productsBand,
  productsBandHead,
  productsBandTitleEm,
  sectionTitle,
  sectionTitleFlush,
  stripArrows,
  stripControls,
} from "@/styles/landingChrome";
import { revealOnScroll } from "@/lib/motion/revealOnScroll";
import { pageContainer, visuallyHidden } from "@/styles/siteChrome";

export type LandingProductsBandProps = {
  /** When provided, skips the best-sellers collection fetch. */
  products?: ProductSummary[];
  title?: ReactNode;
  viewAllHref?: string | null;
  viewAllLabel?: string | null;
  collectionSlug?: string;
};

export function LandingProductsBand({
  products: productsProp,
  title,
  viewAllHref,
  viewAllLabel,
  collectionSlug = "best-sellers",
}: LandingProductsBandProps = {}) {
  // One id per section instance: a page may show the same section twice (UAE-G880).
  const titleId = useId();
  const t = useShopCopy();
  // One id per rail: two rails on a page (NEW LAUNCHES, BEST SELLERS) shared "prodTitle" (UAE-G212).
  const stripRef = useRef<HTMLUListElement>(null);
  const fetched = useHomeCollectionProducts("best-sellers", 8);
  const fromCms = productsProp !== undefined;
  const products = fromCms ? productsProp : fetched.products;
  const pending = fromCms ? false : fetched.pending;
  const live = fromCms ? true : fetched.live;
  const allHref = viewAllHref ?? `/collections/${collectionSlug}`;
  const heading =
    title ?? (
      <TextWithLinks
        text={t("landing.bestSellers.title", linkSlots(["em"]))}
        links={{ em: <em className={productsBandTitleEm}>{t("landing.bestSellers.titleEm")}</em> }}
      />
    );

  // Preload AND fully decode every ingredients hover image once the page is
  // idle (so the first fade-in doesn't blink), card-sized and only on
  // hover-capable screens, and only swap to the ones that actually loaded —
  // a broken hover URL would fade the bottle out onto a blank card.
  const loadedHovers = useLoadedImages(products.map(hoverImageUrl), { hoverOnly: true });

  // Nothing real to show (empty collection or the request failed): no strip.
  if (!pending && products.length === 0) return null;

  const namesScents = products.some((product) => Boolean(product.fragranceFamilyCodes?.length));

  // Towards later / earlier items in either reading direction (UAE-G872).
  const scrollBy = (direction: 1 | -1) => scrollStrip(stripRef.current, direction, 280);

  return (
    <section ref={revealOnScroll} className={productsBand} aria-labelledby={titleId}>
      <div className={pageContainer}>
        <header className={productsBandHead} data-reveal>
          <div>
            {/* A heading of the page's outline, as the other sections' titles are (UAE-G212). */}
            <h2 className={`${sectionTitle} ${sectionTitleFlush}`} id={titleId}>
              {contentOr(title, heading)}
            </h2>
          </div>
          {allHref ? (
            // Named "View all" + the section's heading (UAE-G903: two identical "View all" links).
            <LocaleLink
              className={`${linkUnderline} shrink-0 whitespace-nowrap`}
              href={allHref}
              id={`${titleId}-all`}
              aria-labelledby={`${titleId}-all ${titleId}`}
            >
              {contentOr(viewAllLabel, t("landing.viewAll"))}
            </LocaleLink>
          ) : null}
        </header>

        <ul
          className={productStrip}
          role="list"
          tabIndex={0}
          aria-label={t("landing.bestSellers.strip")}
          aria-busy={pending}
          ref={stripRef}
        >
          {pending ? <HomeStripSkeleton /> : null}
          {/* One wishlist request for the whole rail. */}
          <WishlistStatusScope>
          {products.map((product) => {
            const hover = hoverImageUrl(product);
            const hasIngredientsHover = Boolean(hover && loadedHovers.has(hover));
            return (
              <li
                className={withHoverPicture(stripCard, hasIngredientsHover)}
                key={product.id}
                style={
                  hasIngredientsHover
                    ? ({ "--ingredients-bg": `url(${hover})` } as CSSProperties)
                    : undefined
                }
              >
                {/* Real anchor (not a ::after pseudo-element) stretched over
                    the whole card so it's clickable anywhere — sits below
                    the Add-to-bag button (z-index) so that stays usable.
                    This is the single focusable/accessible link for the
                    card; the media link and name text below are inert. */}
                <LocaleLink
                  className={cardLink}
                  href={`/products/${product.slug}`}
                  aria-label={product.title}
                />
                <div className={railTagStack}>
                  <ProductCardTags badge={live ? product.merchBadge : null} />
                </div>
                <CardCorner product={product} tagged={Boolean(live && product.merchBadge)} rail />
                {/* Ingredients hover art — rendered as a ::before background
                    on `.product-card` (not `.product-card__media`, which
                    has overflow:hidden for the rounded-corner bottle crop),
                    so it can grow past the card edges and show the full
                    scene via `background-size: contain` with zero cropping,
                    at a size close to the bottle's real, uncropped scale. */}
                <div
                  className={
                    live
                      ? hasIngredientsHover
                        ? `${cardMedia} ${cardMediaSwap}`
                        : cardMedia
                      : hasIngredientsHover
                        ? `${cardMediaInset} ${cardMediaSwap}`
                        : cardMediaInset
                  }
                >
                  <LocaleLink
                    className={hasIngredientsHover ? cardMediaLinkSwap : cardMediaLink}
                    href={`/products/${product.slug}`}
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    {product.imageUrl ? (
                      <MediaImage
                        className={hasIngredientsHover ? cardImgSwap : cardImg}
                        src={product.imageUrl}
                        alt={product.title}
                        width={600}
                        height={600}
                        sizes={STRIP_IMAGE_SIZES}
                        loading="lazy"
                      />
                    ) : (
                      <span className={`${bottle} ${cardBottle}`} aria-hidden="true" />
                    )}
                  </LocaleLink>
                </div>
                {/* Its own slot (sibling of the media box, not nested
                    inside it) — the media box is `isolation: isolate` so
                    its own z-index doesn't compete at the card level,
                    which let the ingredients `::before` (z-index 4, a
                    pseudo-element of the card) render on top of the whole
                    media box including this button. Mirroring the media
                    box's exact geometry here keeps the button visually
                    anchored the same way while its z-index competes
                    directly against `::before` and wins. */}
                {/* Not buyable now (no price, not sold here, out of stock): "Notify me", as on the
                    collection cards; before, the card showed nothing at all (C110). */}
                <div className={cardAddSlot}>
                  {product.price == null || product.isSellable === false || product.inStock === false ? (
                    <StockAlertButton product={product} appearance="card" />
                  ) : (
                    <AddToBagButton product={product} variant="product" />
                  )}
                </div>
                <div>
                  <CardScent codes={product.fragranceFamilyCodes} reserve={namesScents} />
                  <p className={cardName}>{product.title}</p>
                  <p className={cardPrice}>
                    {/* This shopper's price (list, markdown, automatic discount: the one rule, D56). */}
                    <ShopperPrice product={product} unavailable={t("cart.unavailable.UNAVAILABLE")} showPercent={false} />
                  </p>
                </div>
              </li>
            );
          })}
          </WishlistStatusScope>
        </ul>

        <div className={stripControls}>
          <div className={stripArrows}>
            <button
              className={arrowOutline}
              type="button"
              onClick={() => scrollBy(-1)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                aria-hidden="true"
              >
                <path d="M15 5l-7 7 7 7" />
              </svg>
              <span className={visuallyHidden}>{t("landing.bestSellers.left")}</span>
            </button>
            <button
              className={arrowOutline}
              type="button"
              onClick={() => scrollBy(1)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                aria-hidden="true"
              >
                <path d="M9 5l7 7-7 7" />
              </svg>
              <span className={visuallyHidden}>{t("landing.bestSellers.right")}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
