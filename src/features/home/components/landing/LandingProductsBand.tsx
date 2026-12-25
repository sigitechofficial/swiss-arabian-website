"use client";

import { contentOr } from "@/lib/i18n/ContentLanguage";
import { type ReactNode, useId } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useHomeCollectionProducts } from "../../hooks/useHomeCollectionProducts";
import { HomeStripSkeleton } from "./HomeStripSkeleton";
import { WishlistStatusScope } from "@/features/wishlist/components/WishlistStatusScope";
import { CatalogProductCard } from "@/features/catalog/components/catalog/CatalogProductCard";
import { useCardOffers } from "@/features/promotions/hooks/useCardOffers";
import { productStrip } from "@/styles/productCard";
import {
  linkUnderline,
  productsBand,
  productsBandHead,
  productsBandTitleEm,
  sectionTitle,
  sectionTitleFlush,
  headedStrip,
  headedStripControls,
} from "@/styles/landingChrome";
import { useDragStrip } from "@/lib/layout/dragScroll";
import { RailArrows } from "./RailArrows";
import { revealOnScroll } from "@/lib/motion/revealOnScroll";
import { pageContainer } from "@/styles/siteChrome";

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
  const [stripRef, attachStrip] = useDragStrip<HTMLUListElement>();
  const fetched = useHomeCollectionProducts("best-sellers", 8);
  const fromCms = productsProp !== undefined;
  const products = fromCms ? productsProp : fetched.products;
  const pending = fromCms ? false : fetched.pending;
  const cardOffer = useCardOffers(products.map((product) => product.id));
  const allHref = viewAllHref ?? `/collections/${collectionSlug}`;
  const heading =
    title ?? (
      <TextWithLinks
        text={t("landing.bestSellers.title", linkSlots(["em"]))}
        links={{ em: <em className={productsBandTitleEm}>{t("landing.bestSellers.titleEm")}</em> }}
      />
    );

  // Nothing real to show (empty collection or the request failed): no strip.
  if (!pending && products.length === 0) return null;

  const namesScents = products.some((product) => Boolean(product.fragranceFamilyCodes?.length));

  return (
    <section ref={revealOnScroll} className={productsBand} aria-labelledby={titleId}>
      <div className={`${pageContainer} ${headedStrip}`}>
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
          ref={attachStrip}
        >
          {pending ? <HomeStripSkeleton /> : null}
          {/* One wishlist request for the whole rail. */}
          <WishlistStatusScope>
            {products.map((product) => (
              <CatalogProductCard
                key={product.id}
                product={product}
                rail
                reserveScent={namesScents}
                {...cardOffer(product.id)}
              />
            ))}
          </WishlistStatusScope>
        </ul>

        <RailArrows
          railRef={stripRef}
          previousLabel={t("landing.bestSellers.left")}
          nextLabel={t("landing.bestSellers.right")}
          className={headedStripControls}
        />
      </div>
    </section>
  );
}
