import { surfaceCard, surfaceCardPad } from "./shopChrome";
import { pageHeroBadge, pageHeroEyebrow, pageHeroHeader, pageHeroIntro, pageHeroTitle } from "./pageHeroChrome";

export {
  pageHeroHeader as trackHeader,
  pageHeroBadge as trackBadge,
  pageHeroEyebrow as trackEyebrow,
  pageHeroTitle as trackTitle,
  pageHeroIntro as trackIntro,
};

/**
 * Order tracking (`/track` and `/track/[orderNumber]`): one header and one card for both screens.
 * The header is the shared service-page head (copper eyebrow: it was a pale beige on the cream page
 * and read as faded); the form sits in the shop's content card (as the return terms).
 */

/** The page column: wide enough for the form and the recent orders, centred. */
export const trackColumn = "mx-auto flex w-full max-w-[520px] flex-col gap-5 pt-2 pb-16 sm:pt-4";

/** The tracking result: the progress and timeline panels need the wider column. */
export const trackResultColumn = "mx-auto flex w-full max-w-3xl flex-col gap-5 pt-2 pb-16 sm:pt-4";

/** An order number as the title: one line on a phone (an identifier never wraps mid-code). */
export const trackNumberTitle =
  "m-0 font-[family-name:var(--font-display)] text-[clamp(1.15rem,4.6vw,2.1rem)] leading-[1.15] font-normal tracking-[0.01em] whitespace-nowrap text-[var(--ink)]";

/** A form or list on the tracking screens. */
export const trackCard = `${surfaceCard} ${surfaceCardPad}`;

export const trackCardBody = "flex flex-col gap-4";

/** The line under the form; its links read as links. */
export const trackFootnote =
  "m-0 text-center text-label leading-[1.6] text-[var(--ink-2)] [&_a]:font-medium [&_a]:text-copper [&_a]:underline [&_a]:underline-offset-[3px] [&_a:hover]:text-copper-deep";
