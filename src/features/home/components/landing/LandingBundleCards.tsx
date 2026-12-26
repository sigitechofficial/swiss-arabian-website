"use client";

import { useId } from "react";
import { SizedImage } from "@/components/ui/SizedImage";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { contentOr } from "@/lib/i18n/ContentLanguage";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { titleWords } from "@/lib/i18n/wordCase";
import { useDragStrip } from "@/lib/layout/dragScroll";
import { revealOnScroll } from "@/lib/motion/revealOnScroll";
import {
  bundleCard,
  bundleCardBody,
  bundleCardCta,
  bundleCardLink,
  bundleCardMedia,
  bundleCardName,
  bundleCardPhoto,
  bundleCardPrice,
  bundleCardSaving,
  bundleCardText,
  bundleGiftSets,
  bundleRowShape,
} from "@/styles/bundleCards";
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
import { pageContainer, pillOutline } from "@/styles/siteChrome";
import { useBundleLinks } from "../../hooks/useBundleLinks";
import { useHomeCollectionProducts } from "../../hooks/useHomeCollectionProducts";
import { RailArrows } from "./RailArrows";

/** The most bundles the row holds; the collection page has the rest. */
const MAX_BUNDLES = 8;

export type LandingBundleCardsProps = {
  heading?: string | null;
  primaryCtaLabel?: string | null;
  primaryCtaHref?: string | null;
  secondaryCtaLabel?: string | null;
  secondaryCtaHref?: string | null;
  cardCtaLabel?: string | null;
  /** Bundles picked in the admin; not set: the market's own bundles collection. */
  products?: ProductSummary[];
};

function BundleCard({
  product,
  count,
  ctaLabel,
}: {
  product: ProductSummary;
  count: number;
  ctaLabel?: string | null;
}) {
  const t = useShopCopy();
  const price = useProductDisplayPrice(product);
  // The server's own percentage: the website never works one out.
  const percentOff = price?.percentOff ?? price?.promoPercent ?? 0;
  const shape = bundleRowShape(count);
  const text = product.formatLabel || product.subtitle;

  return (
    <li className={`${bundleCard} ${shape.card}`}>
      <span className={`${bundleCardMedia} ${shape.media}`}>
        {product.imageUrl ? (
          <SizedImage
            className={bundleCardPhoto}
            src={product.imageUrl}
            alt=""
            width={720}
            sizes="(max-width: 767px) 80vw, 50vw"
          />
        ) : null}
        {percentOff > 0 ? (
          <span className={bundleCardSaving}>{t("promo.percentOff", { percent: percentOff })}</span>
        ) : null}
      </span>
      <div className={bundleCardBody}>
        <h3 className={bundleCardName}>
          <LocaleLink className={bundleCardLink} href={`/products/${product.slug}`}>
            {titleWords(product.title)}
          </LocaleLink>
        </h3>
        {text ? <p className={bundleCardText} dir="auto">{text}</p> : null}
        <div className={bundleCardPrice}>
          <span>
            <ShopperPrice product={product} unavailable={t("cart.unavailable.UNAVAILABLE")} showPercent={false} />
          </span>
          {/* The name's link covers the whole card; this is only its picture of a button. */}
          <span className={bundleCardCta} aria-hidden="true">
            {contentOr(ctaLabel, t("landing.bundles.panelCta"))}
          </span>
        </div>
      </div>
    </li>
  );
}

function BundleCardsSkeleton() {
  const shape = bundleRowShape(2);
  return [0, 1].map((index) => (
    <li key={index} className={`${bundleCard} ${shape.card}`} aria-hidden="true">
      <span className={`${bundleCardMedia} ${shape.media} loading-shape`} />
      <div className={bundleCardBody}>
        <span className="h-5 w-1/2 loading-shape rounded-sm" />
        <span className="h-10 w-4/5 loading-shape rounded-sm" />
        <span className="mt-auto h-11 w-2/5 loading-shape rounded-sm" />
      </div>
    </li>
  ));
}

/**
 * The bundles of the market as big photo cards: two side by side, more in a row that scrolls
 * (Swiss Arabian, 2026-12-26: the banner showed a perfume that is in no bundle, and phones saw
 * neither a bundle nor a price). The banner stays available as the section's other layout.
 */
export function LandingBundleCards({
  heading: headingProp,
  primaryCtaLabel,
  primaryCtaHref = "/collections/bundles",
  secondaryCtaLabel,
  secondaryCtaHref,
  cardCtaLabel,
  products: productsProp,
}: LandingBundleCardsProps = {}) {
  const titleId = useId();
  const t = useShopCopy();
  const [railRef, attachRail] = useDragStrip<HTMLUListElement>();
  const { giftHref } = useBundleLinks(secondaryCtaHref);
  const fromCms = productsProp !== undefined;
  const fetched = useHomeCollectionProducts(fromCms ? null : "bundles", MAX_BUNDLES);
  const products = fromCms ? productsProp : fetched.products;
  const pending = fetched.pending;

  // No bundle to show in this market: no section.
  if (!pending && products.length === 0) return null;

  // Not set by the CMS (undefined): the house wording in the page's language.
  const heading = headingProp === undefined ? t("landing.bundles.heading") : headingProp;
  return (
    <section
      ref={revealOnScroll}
      className={`${homeTone} ${sectionBlock}`}
      data-bundle-section="cards"
      aria-labelledby={titleId}
    >
      <div className={`${pageContainer} ${headedStrip}`}>
        <header className={`${headSpace} flex items-center justify-between gap-4`} data-reveal>
          <h2 className={`${sectionTitle} ${sectionTitleFlush}`} id={titleId}>
            {heading ? contentOr(headingProp, heading) : t("landing.bundles.primary")}
          </h2>
          <div className="flex shrink-0 items-center gap-6">
            {/* Phones have it as a button under the row. */}
            {giftHref ? (
              <span className="max-[767px]:hidden">
                <LocaleLink className={`${linkUnderline} whitespace-nowrap`} href={giftHref}>
                  {contentOr(secondaryCtaLabel, t("landing.bundles.secondary"))}
                </LocaleLink>
              </span>
            ) : null}
            {primaryCtaHref ? (
              <LocaleLink className={`${linkUnderline} whitespace-nowrap`} href={primaryCtaHref}>
                {contentOr(primaryCtaLabel, t("landing.bundles.primary"))}
              </LocaleLink>
            ) : null}
          </div>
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
          {pending ? <BundleCardsSkeleton /> : null}
          {products.map((product) => (
            <BundleCard key={product.id} product={product} count={products.length} ctaLabel={cardCtaLabel} />
          ))}
        </ul>
        <RailArrows
          railRef={railRef}
          previousLabel={t("landing.reviews.previous")}
          nextLabel={t("landing.reviews.next")}
          className={headedStripControls}
        />
      </div>
      {giftHref ? (
        <div className={`${pageContainer} ${bundleGiftSets}`}>
          <LocaleLink className={pillOutline} href={giftHref}>
            {contentOr(secondaryCtaLabel, t("landing.bundles.secondary"))}
          </LocaleLink>
        </div>
      ) : null}
    </section>
  );
}
