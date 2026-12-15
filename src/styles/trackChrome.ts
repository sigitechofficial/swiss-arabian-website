import { surfaceCard } from "./shopChrome";

/**
 * Order tracking (`/track` and `/track/[orderNumber]`): one header and one card for both screens.
 * The eyebrow is copper (it was a pale beige on the cream page and read as faded), the title is
 * the shop's display size, and the form sits in the shop's content card (as the return terms).
 */

/** The page column: wide enough for the form and the recent orders, centred. */
export const trackColumn = "mx-auto flex w-full max-w-[520px] flex-col gap-5 pt-2 pb-16 sm:pt-4";

/** The tracking result: the progress and timeline panels need the wider column. */
export const trackResultColumn = "mx-auto flex w-full max-w-3xl flex-col gap-5 pt-2 pb-16 sm:pt-4";

export const trackHeader = "mb-3 flex flex-col items-center text-center";

/** The package badge above the eyebrow (decorative). */
export const trackBadge =
  `${surfaceCard} mb-4 grid size-14 place-items-center rounded-full! text-copper [&_svg]:size-6`;

export const trackEyebrow = "m-0 mb-2 text-caption font-semibold tracking-[0.14em] text-copper uppercase";

export const trackTitle =
  "m-0 font-[family-name:var(--font-display)] text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.1] font-normal tracking-[-0.015em] text-[var(--ink)]";

/** An order number as the title: one line on a phone (an identifier never wraps mid-code). */
export const trackNumberTitle =
  "m-0 font-[family-name:var(--font-display)] text-[clamp(1.15rem,4.6vw,2.1rem)] leading-[1.15] font-normal tracking-[0.01em] whitespace-nowrap text-[var(--ink)]";

export const trackIntro = "m-0 mt-3 max-w-[44ch] text-body-sm leading-[1.65] text-[var(--ink-2)]";

/** A form or list on the tracking screens. */
export const trackCard = `${surfaceCard} p-5 sm:p-8`;

export const trackCardBody = "flex flex-col gap-4";

/** The line under the form; its links read as links. */
export const trackFootnote =
  "m-0 text-center text-label leading-[1.6] text-[var(--ink-2)] [&_a]:font-medium [&_a]:text-copper [&_a]:underline [&_a]:underline-offset-[3px] [&_a:hover]:text-copper-deep";
