"use client";

import { contentOr } from "@/lib/i18n/ContentLanguage";
import { useId } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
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
  sectionHead,
  sectionTitle,
  sectionTitleFlush,
  headedStrip,
  headedStripControls,
  trendTitleRow,
  trendingSection,
} from "@/styles/landingChrome";
import { useDragStrip } from "@/lib/layout/dragScroll";
import { RailArrows } from "./RailArrows";
import { revealOnScroll } from "@/lib/motion/revealOnScroll";
import { pageContainer } from "@/styles/siteChrome";

export type LandingTrendingProps = {
  /** When provided, skips the trending collection fetch. */
  products?: ProductSummary[];
  title?: string;
  viewAllHref?: string | null;
  viewAllLabel?: string | null;
  collectionSlug?: string;
};

export function LandingTrending({
  products: productsProp,
  title: titleProp,
  viewAllHref,
  viewAllLabel,
  collectionSlug = "trending",
}: LandingTrendingProps = {}) {
  // One id per section instance: a page may show the same section twice (UAE-G880).
  const titleId = useId();
  const t = useShopCopy();
  const title = titleProp ?? t("landing.trending.title");
  const [stripRef, attachStrip] = useDragStrip<HTMLUListElement>();
  const fetched = useHomeCollectionProducts("trending", 8);
  const fromCms = productsProp !== undefined;
  const products = fromCms ? productsProp : fetched.products;
  const pending = fromCms ? false : fetched.pending;
  const cardOffer = useCardOffers(products.map((product) => product.id));
  const allHref = viewAllHref ?? `/collections/${collectionSlug}`;

  // Nothing real to show (empty collection or the request failed): no strip.
  if (!pending && products.length === 0) return null;

  const namesScents = products.some((product) => Boolean(product.fragranceFamilyCodes?.length));

  return (
    <section ref={revealOnScroll} className={trendingSection} aria-labelledby={titleId}>
      <div className={`${pageContainer} ${headedStrip}`}>
        <header className={`${sectionHead} flex max-w-none flex-col items-stretch`} data-reveal>
          <div className={trendTitleRow}>
            <h2 className={`${sectionTitle} ${sectionTitleFlush}`} id={titleId}>
              {contentOr(titleProp, title)}
            </h2>
            {allHref ? (
              // Named "View all" + the section's heading (UAE-G903).
              <LocaleLink
                className={`${linkUnderline} shrink-0 self-center whitespace-nowrap`}
                href={allHref}
                id={`${titleId}-all`}
                aria-labelledby={`${titleId}-all ${titleId}`}
              >
                {contentOr(viewAllLabel, t("landing.viewAll"))}
              </LocaleLink>
            ) : null}
          </div>
        </header>
        <ul
          className={productStrip}
          data-reveal="row"
          role="list"
          tabIndex={0}
          aria-label={t("landing.trending.strip")}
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
          previousLabel={t("landing.trending.left")}
          nextLabel={t("landing.trending.right")}
          className={headedStripControls}
        />
      </div>
    </section>
  );
}
