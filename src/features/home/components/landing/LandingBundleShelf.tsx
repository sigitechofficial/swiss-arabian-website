"use client";

import { useId, useState } from "react";
import { CatalogProductCard } from "@/features/catalog/components/catalog/CatalogProductCard";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useCardOffers } from "@/features/promotions/hooks/useCardOffers";
import { WishlistStatusScope } from "@/features/wishlist/components/WishlistStatusScope";
import { contentOr } from "@/lib/i18n/ContentLanguage";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useDragStrip } from "@/lib/layout/dragScroll";
import { revealOnScroll } from "@/lib/motion/revealOnScroll";
import { bundleTab, bundleTabs } from "@/styles/bundleCards";
import {
  headedStrip,
  headedStripControls,
  headSpace,
  homeTone,
  linkUnderline,
  sectionBlock,
  sectionTitle,
  sectionTitleFlush,
} from "@/styles/landingChrome";
import { productStrip } from "@/styles/productCard";
import { pageContainer } from "@/styles/siteChrome";
import { useBundleLinks } from "../../hooks/useBundleLinks";
import { useHomeCollectionProducts } from "../../hooks/useHomeCollectionProducts";
import { HomeStripSkeleton } from "./HomeStripSkeleton";
import type { LandingBundleCardsProps } from "./LandingBundleCards";
import { RailArrows } from "./RailArrows";

/** The most of each kind the row holds; their collection pages have the rest. */
const MAX_EACH = 8;

type Shown = "all" | "bundles" | "gifts";

/**
 * The market's bundles and gift sets in one row of the shop's product cards, with a choice of
 * either (Swiss Arabian, 2026-12-26): the bundles section's layout for a market with many sets.
 */
export function LandingBundleShelf({
  heading: headingProp,
  primaryCtaLabel,
  primaryCtaHref = "/collections/bundles",
  secondaryCtaLabel,
  secondaryCtaHref,
  products: productsProp,
}: Omit<LandingBundleCardsProps, "cardCtaLabel"> = {}) {
  const titleId = useId();
  const t = useShopCopy();
  const [shown, setShown] = useState<Shown>("all");
  const [railRef, attachRail] = useDragStrip<HTMLUListElement>();
  const { giftHref, giftSlug } = useBundleLinks(secondaryCtaHref);
  const fromCms = productsProp !== undefined;
  const fetchedBundles = useHomeCollectionProducts(fromCms ? null : "bundles", MAX_EACH);
  const fetchedGifts = useHomeCollectionProducts(giftSlug, MAX_EACH);

  const bundles: ProductSummary[] = fromCms ? productsProp : fetchedBundles.products;
  // A set in both collections stands once, with the bundles.
  const gifts = fetchedGifts.products.filter((gift) => !bundles.some((bundle) => bundle.id === gift.id));
  const pending = fetchedBundles.pending || fetchedGifts.pending;
  const products = shown === "bundles" ? bundles : shown === "gifts" ? gifts : [...bundles, ...gifts];
  const cardOffer = useCardOffers([...bundles, ...gifts].map((product) => product.id));

  // No bundle and no gift set to show in this market: no section.
  if (!pending && bundles.length + gifts.length === 0) return null;

  const heading = headingProp === undefined ? t("landing.bundles.heading") : headingProp;
  const link =
    shown === "gifts"
      ? { href: giftHref, label: contentOr(secondaryCtaLabel, t("landing.bundles.secondary")) }
      : { href: primaryCtaHref, label: contentOr(primaryCtaLabel, t("landing.bundles.primary")) };
  const tabs: Array<{ key: Shown; label: string }> = [
    { key: "all", label: t("catalog.filters.all") },
    { key: "bundles", label: t("landing.bundles.tab") },
    { key: "gifts", label: t("search.shortcut.giftSets") },
  ];
  const namesScents = products.some((product) => Boolean(product.fragranceFamilyCodes?.length));

  return (
    <section
      ref={revealOnScroll}
      className={`${homeTone} ${sectionBlock}`}
      data-bundle-section="shelf"
      aria-labelledby={titleId}
    >
      <div className={`${pageContainer} ${headedStrip}`}>
        <header className={headSpace} data-reveal>
          <div className="flex items-center justify-between gap-4">
            <h2 className={`${sectionTitle} ${sectionTitleFlush}`} id={titleId}>
              {heading ? contentOr(headingProp, heading) : t("landing.bundles.primary")}
            </h2>
            {link.href ? (
              <LocaleLink className={`${linkUnderline} shrink-0 whitespace-nowrap`} href={link.href}>
                {link.label}
              </LocaleLink>
            ) : null}
          </div>
          {/* Only one kind in this market: nothing to choose. */}
          {bundles.length > 0 && gifts.length > 0 ? (
            <div className={bundleTabs} role="group" aria-labelledby={titleId}>
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  className={bundleTab}
                  type="button"
                  aria-pressed={shown === tab.key}
                  onClick={() => {
                    setShown(tab.key);
                    if (railRef.current) railRef.current.scrollLeft = 0;
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : null}
        </header>
        <ul
          className={productStrip}
          data-reveal="row"
          role="list"
          tabIndex={0}
          aria-labelledby={titleId}
          aria-busy={pending}
          ref={attachRail}
        >
          {pending && products.length === 0 ? <HomeStripSkeleton /> : null}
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
          railRef={railRef}
          previousLabel={t("landing.trending.left")}
          nextLabel={t("landing.trending.right")}
          className={`${headedStripControls} self-start!`}
        />
      </div>
    </section>
  );
}
