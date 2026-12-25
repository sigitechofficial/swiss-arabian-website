import { pageContainer } from "@/styles/siteChrome";

/**
 * The SEO text above the footer (home page) and under a collection: supporting copy, so a quiet
 * heading aligned with its text, as on the live store. It used the home page's section title
 * (up to 2.35rem, centred), which made the block the loudest thing on the page.
 */
export const seoTextHeading =
  "m-0 mb-3 text-title-sm leading-snug font-semibold tracking-[0.01em] text-[var(--ink)] sm:text-title";

/** In line with the page; only the lines of text are kept to a readable length. */
export const seoTextInner = `${pageContainer} py-8 [&>*]:max-w-5xl`;
