"use client";

import { LandingBundleCards } from "@/features/home/components/landing/LandingBundleCards";
import { LandingBundleShelf } from "@/features/home/components/landing/LandingBundleShelf";
import { LandingBundles } from "@/features/home/components/landing/LandingBundles";
import { mapCmsProducts } from "../../utils/mapCmsProduct";
import type { CmsLink } from "../../types/cmsHome.types";
import { resolveCmsLink, type CmsLinkContext } from "../../utils/resolveCmsLink";

export type CmsBundlePromotionData = {
  /**
   * "cards": the bundles as photo cards (also when not set); "shelf": bundles and gift sets in one
   * row of product cards; "banner": one picture with a small card on it.
   */
  layoutVariant?: "cards" | "shelf" | "banner" | null;
  eyebrow?: string | null;
  heading?: string | null;
  description?: string | null;
  desktopImage?: string;
  mobileImage?: string | null;
  primaryCtaLabel?: string | null;
  primaryLink?: CmsLink | null;
  secondaryCtaLabel?: string | null;
  secondaryLink?: CmsLink | null;
  panelEnabled?: boolean;
  panelTitle?: string | null;
  panelCtaLabel?: string | null;
  panelLink?: CmsLink | null;
  products?: unknown;
};

type Props = {
  data: CmsBundlePromotionData;
  linkContext?: CmsLinkContext;
};

export function CmsBundlePromotion({ data, linkContext }: Props) {
  const picked = mapCmsProducts(data.products);
  // No products picked: the card shows the market's bundles collection (same as the built-in homepage).
  const products = picked.length ? picked : undefined;

  if (data.layoutVariant === "shelf") {
    return (
      <LandingBundleShelf
        heading={data.heading}
        primaryCtaLabel={data.primaryCtaLabel}
        primaryCtaHref={resolveCmsLink(data.primaryLink, linkContext)}
        secondaryCtaLabel={data.secondaryCtaLabel}
        secondaryCtaHref={resolveCmsLink(data.secondaryLink, linkContext)}
        products={products}
      />
    );
  }

  if (data.layoutVariant !== "banner") {
    return (
      <LandingBundleCards
        heading={data.heading}
        primaryCtaLabel={data.primaryCtaLabel}
        primaryCtaHref={resolveCmsLink(data.primaryLink, linkContext)}
        secondaryCtaLabel={data.secondaryCtaLabel}
        secondaryCtaHref={resolveCmsLink(data.secondaryLink, linkContext)}
        cardCtaLabel={data.panelCtaLabel}
        products={products}
      />
    );
  }

  const desktop = data.desktopImage?.trim();
  if (!desktop) return null;

  return (
    <LandingBundles
      eyebrow={data.eyebrow}
      heading={data.heading}
      description={data.description}
      desktopImage={desktop}
      mobileImage={data.mobileImage}
      primaryCtaLabel={data.primaryCtaLabel}
      primaryCtaHref={resolveCmsLink(data.primaryLink, linkContext)}
      secondaryCtaLabel={data.secondaryCtaLabel}
      secondaryCtaHref={resolveCmsLink(data.secondaryLink, linkContext)}
      panelEnabled={data.panelEnabled !== false}
      panelTitle={data.panelTitle}
      panelCtaLabel={data.panelCtaLabel}
      panelCtaHref={resolveCmsLink(data.panelLink, linkContext)}
      products={products}
    />
  );
}
