/**
 * Section headings (Swiss team, 2026-12-25: smaller): 28px on a laptop, shrinking with the window; the
 * landing and product pages have their own, smaller size. The page's own title stays above it.
 */

/**
 * The landing page's section headings, the story's and the videos' included, and the product page's: 20px at
 * every size, medium on a laptop (owner, 2026-12-28; 28px bold before) and one step bolder on phones
 * (owner, 2026-12-26). The site's typeface has no 600: it shows its 700.
 */
export const landingHeadingSize = "text-title! font-medium max-[767px]:font-semibold";

/** Shopping pages (search, bag…): 16px on phones, where products follow each other closely. */
export const sectionHeadingSize = "text-[clamp(1.375rem,2.2vw,1.75rem)] max-[767px]:text-body-lg";

/** Reading pages (story, FAQ, policies, blog): 22px on phones, still above the 16px reading text. */
export const readingHeadingSize = "text-[clamp(1.375rem,2.2vw,1.75rem)] leading-[1.2]";
