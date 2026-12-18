import type { MessageKey, Translator } from "@/lib/i18n/messages";

export type HeroSlide = {
  id: string;
  image: string;
  alt: string;
  /** Cover focal point — bottles sit differently on each banner. */
  objectPosition: string;
  /** The phone banner (a separate art-directed file), shown up to 700 px wide (C81). */
  mobileImage?: string;
  /** The phone banner's crop, from its Media Library focal point (absent: same as desktop). */
  mobileObjectPosition?: string;
  /**
   * The slide's own words (a discount's slide, for example). When a slide has a title or
   * lead, the hero shows these while that slide is on screen instead of the section's.
   */
  eyebrow?: string;
  title?: string;
  lead?: string;
  cta?: { href: string; label: string } | null;
  /** Where a click on the picture goes (C64): banners carry their own words, the picture is the link. */
  href?: string;
};

/** The house banners shown while the market's home has no hero slides of its own. */
const FALLBACK_SLIDES: ReadonlyArray<Omit<HeroSlide, "alt"> & { altKey: MessageKey }> = [
  {
    id: "shaghaf-powder",
    image: "/assets/storefront/banner-shaghaf-powder.jpg",
    altKey: "home.heroFallback.powderAlt",
    objectPosition: "70% 62%",
  },
  {
    id: "shaghaf-splash",
    image: "/assets/storefront/banner-shaghaf-splash.jpg",
    altKey: "home.heroFallback.splashAlt",
    objectPosition: "55% 48%",
  },
];

/** The house banners, described in the page's language. */
export function fallbackHeroSlides(t: Translator): HeroSlide[] {
  return FALLBACK_SLIDES.map(({ altKey, ...slide }) => ({ ...slide, alt: t(altKey) }));
}
