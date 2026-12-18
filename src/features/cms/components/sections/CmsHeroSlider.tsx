"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { LandingHero } from "@/features/home/components/landing/LandingHero";
import type { HeroSlide } from "@/features/home/constants/heroSlides";
import type { HeroArtSize } from "@/features/home/components/landing/LandingHero";
import type { CmsLink } from "../../types/cmsHome.types";
import {
  resolveCmsLink,
  type CmsLinkContext,
} from "../../utils/resolveCmsLink";

type Slide = {
  id?: string;
  desktopImage?: string;
  mobileImage?: string | null;
  /** The images' pixel sizes, from the media library (QA-33); absent when unknown. */
  desktopImageSize?: HeroArtSize | null;
  mobileImageSize?: HeroArtSize | null;
  altText?: string | null;
  objectPosition?: string | null;
  /** The phone image's crop, from its Media Library focal point. */
  mobileObjectPosition?: string | null;
  eyebrow?: string | null;
  heading?: string | null;
  description?: string | null;
  ctaLabel?: string | null;
  link?: CmsLink | null;
};

export type CmsHeroSliderData = {
  slides?: Slide[];
  autoplay?: boolean;
  autoplayIntervalMs?: number;
  showNavigation?: boolean;
  eyebrow?: string | null;
  heading?: string | null;
  subheading?: string | null;
  ctaLabel?: string | null;
  link?: CmsLink | null;
  secondaryCtaLabel?: string | null;
  secondaryLink?: CmsLink | null;
};

type Props = {
  data: CmsHeroSliderData;
  linkContext?: CmsLinkContext;
};

export function CmsHeroSlider({ data, linkContext }: Props) {
  const t = useShopCopy();
  const slideCta = (s: Slide) => {
    const href = resolveCmsLink(s.link, linkContext);
    if (!href) return null;
    return {
      href,
      label: s.ctaLabel?.trim() || data.ctaLabel?.trim() || t("cms.hero.shopNow"),
    };
  };
  const slides: HeroSlide[] = (data.slides ?? [])
    .filter((s) => s.desktopImage?.trim())
    .map((s, index) => ({
      id: s.id?.trim() || `slide-${index}`,
      image: s.desktopImage!.trim(),
      mobileImage: s.mobileImage?.trim() || undefined,
      alt: s.altText?.trim() || s.heading?.trim() || "",
      objectPosition: s.objectPosition?.trim() || "50% 50%",
      mobileObjectPosition: s.mobileObjectPosition?.trim() || undefined,
      // The slide's own words (a discount's slide); the hero shows them while it is on screen.
      eyebrow: s.eyebrow?.trim() || undefined,
      title: s.heading?.trim() || undefined,
      lead: s.description?.trim() || undefined,
      cta: slideCta(s),
      // The whole picture opens the slide's page, as on the live store (C64).
      href: resolveCmsLink(s.link, linkContext) || undefined,
    }));

  if (!slides.length) return null;

  const primaryHref = resolveCmsLink(data.link, linkContext);
  const secondaryHref = resolveCmsLink(data.secondaryLink, linkContext);
  const first = data.slides?.[0];
  // The box follows the first banner whose size the media library knows: a slideshow's banners
  // share one shape (Shopify's "adapt to first image"). Some imported banners have no size on
  // record (Azure dev: 1 of the UAE's 4), which must not undo the shape for the rest.
  const firstShown = data.slides?.find((s) => s.desktopImage?.trim() && s.desktopImageSize);

  return (
    <LandingHero
      // Words only where the admin wrote them. Banners carry their own printed words, so an empty
      // field shows nothing, never the house "East Meets West" drawn over them (C81).
      eyebrow={data.eyebrow?.trim() || first?.eyebrow?.trim() || ""}
      title={data.heading?.trim() || first?.heading?.trim() || ""}
      lead={data.subheading?.trim() || first?.description?.trim() || ""}
      slides={slides}
      autoplay={data.autoplay}
      autoplayIntervalMs={data.autoplayIntervalMs}
      showNavigation={data.showNavigation}
      artSize={{
        desktop: firstShown?.desktopImageSize,
        // The phone shows the desktop art when there is no phone art; phone art of unknown size
        // keeps the usual phone hero height.
        mobile: firstShown?.mobileImage?.trim()
          ? (firstShown.mobileImageSize ?? null)
          : firstShown?.desktopImageSize,
      }}
      primaryCta={
        primaryHref
          ? {
              href: primaryHref,
              label: data.ctaLabel?.trim() || t("cms.hero.shopNow"),
            }
          : null
      }
      secondaryCta={
        secondaryHref
          ? {
              href: secondaryHref,
              label: data.secondaryCtaLabel?.trim() || t("cms.hero.learnMore"),
            }
          : null
      }
    />
  );
}
