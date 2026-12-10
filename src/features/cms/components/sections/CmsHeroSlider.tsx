"use client";

import { LandingHero } from "@/features/home/components/landing/LandingHero";
import type { HeroSlide } from "@/features/home/constants/heroSlides";
import type { CmsLink } from "../../types/cmsHome.types";
import {
  resolveCmsLink,
  type CmsLinkContext,
} from "../../utils/resolveCmsLink";

type Slide = {
  id?: string;
  desktopImage?: string;
  mobileImage?: string | null;
  altText?: string | null;
  objectPosition?: string | null;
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
  const slideCta = (s: Slide) => {
    const href = resolveCmsLink(s.link, linkContext);
    if (!href) return null;
    return {
      href,
      label: s.ctaLabel?.trim() || data.ctaLabel?.trim() || "Shop now",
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
      primaryCta={
        primaryHref
          ? {
              href: primaryHref,
              label: data.ctaLabel?.trim() || "Shop now",
            }
          : null
      }
      secondaryCta={
        secondaryHref
          ? {
              href: secondaryHref,
              label: data.secondaryCtaLabel?.trim() || "Learn more",
            }
          : null
      }
    />
  );
}
