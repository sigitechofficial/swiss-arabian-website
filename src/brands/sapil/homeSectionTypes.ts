/**
 * The CMS section types Sapil's home shows (`planHome` below); every other type is skipped. Reported to
 * the backend in the site's capability report, so the admin offers Sapil staff only these sections.
 * `cmsSections.sectionTypes.test.ts` keeps it equal to `planHome`'s cases (in cmsSections.ts).
 * Constants only: the build's startup report (instrumentation) reads it through
 * `@brand-ui/home-sections` without loading any component.
 */
export const SAPIL_HOME_SECTION_TYPES = [
  "HERO_GALLERY",
  "HERO_SLIDER",
  "HERO_BANNER",
  "SHOPABLE_VIDEO_SHOWCASE",
  "BUNDLE_PROMOTION_SHOWCASE",
  "PRODUCT_CAROUSEL",
  "FEATURED_COLLECTION",
  "COLLECTION_SHOWCASE",
  "TRENDING_PRODUCTS",
  "MOOD_PICKER",
  "FRAGRANCE_NOTES_SHOWCASE",
  "BRAND_STORY",
  "NEWSLETTER_SIGNUP",
  "WEBSITE_FORM",
] as const;

/** This brand's home section types (`@brand-ui/home-sections`). */
export const HOME_SECTION_TYPES: readonly string[] = SAPIL_HOME_SECTION_TYPES;
