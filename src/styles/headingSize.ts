/**
 * One size for every section heading (Swiss team, 2026-12-25: smaller headings, the same on every
 * page): 28px on a laptop, shrinking with the window. The page's own title stays above it.
 */

/**
 * The landing page's section headings, the story's and the videos' included, and the product page's: 28px on a laptop like
 * the other pages, 20px on phones, one step bolder (owner, 2026-12-26). The site's typeface has no
 * 600: it shows its 700.
 */
export const landingHeadingSize = "text-[clamp(1.5rem,2.2vw,1.75rem)]! max-[767px]:text-title! font-semibold";

/** Shopping pages (search, bag…): 16px on phones, where products follow each other closely. */
export const sectionHeadingSize = "text-[clamp(1.375rem,2.2vw,1.75rem)] max-[767px]:text-body-lg";

/** Reading pages (story, FAQ, policies, blog): 22px on phones, still above the 16px reading text. */
export const readingHeadingSize = "text-[clamp(1.375rem,2.2vw,1.75rem)] leading-[1.2]";
