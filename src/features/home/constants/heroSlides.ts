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

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: "shaghaf-powder",
    image: "/assets/storefront/banner-shaghaf-powder.jpg",
    alt: "Shaghaf Oud Marine and St. Moritz bottles with gold and white powder clouds",
    objectPosition: "70% 62%",
  },
  {
    id: "shaghaf-splash",
    image: "/assets/storefront/banner-shaghaf-splash.jpg",
    alt: "Shaghaf Oud Marine and St. Moritz bottles in a splash of water",
    objectPosition: "55% 48%",
  },
];
