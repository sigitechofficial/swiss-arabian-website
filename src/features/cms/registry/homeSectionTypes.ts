/**
 * The CMS section types the shared home renderer (`sectionRegistry.tsx`, Swiss Arabian's home) shows.
 * Reported to the backend in the site's capability report, so the admin offers only sections this
 * website shows. `homeSectionTypes.test.ts` keeps it equal to the renderer's cases.
 */
export const CMS_HOME_SECTION_TYPES = [
  "HERO_BANNER",
  "HERO_SLIDER",
  "IMAGE_BANNER",
  "TEXT_BLOCK",
  "TRUST_INDICATORS",
  "CATEGORY_GRID",
  "CATEGORY_CAROUSEL",
  "COLLECTION_SHOWCASE",
  "PRODUCT_CAROUSEL",
  "FEATURED_COLLECTION",
  "TRENDING_PRODUCTS",
  "IMAGE_WITH_TEXT",
  "BRAND_STORY",
  "BUNDLE_PROMOTION_SHOWCASE",
  "TESTIMONIALS",
  "SUBSCRIPTION_PLANS_SHOWCASE",
  "NEWSLETTER_SIGNUP",
  "FRAGRANCE_NOTES_SHOWCASE",
  "SHOPABLE_VIDEO_SHOWCASE",
  "WEBSITE_FORM",
] as const;
