/**
 * Section headings (Swiss team, 2026-12-25: smaller): 28px on a laptop, shrinking with the window; the
 * landing and product pages have their own, smaller size. The page's own title stays above it.
 */

/**
 * The landing page's section headings, the story's and the videos' included, and the product page's: 20px on
 * a laptop, 18px on phones, medium on both (owner, 2026-12-28; 28px and 20px bold before).
 */
export const landingHeadingSize = "text-title! max-[767px]:text-title-sm! font-medium";

/** Section headings on the compact pages (the Journal, Contact us): 18px, medium (owner, 2026-12-31). */
export const compactHeadingSize = "text-title-sm! leading-6.5 font-medium";

/** Shopping pages (search, bag…): 16px on phones, where products follow each other closely. */
export const sectionHeadingSize = "text-[clamp(1.375rem,2.2vw,1.75rem)] max-[767px]:text-body-lg";

/** Reading pages (story, FAQ, policies, blog): 22px on phones, still above the 16px reading text. */
export const readingHeadingSize = "text-title leading-[1.25] max-[767px]:text-title-sm";
