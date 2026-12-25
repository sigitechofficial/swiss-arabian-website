import { surfaceCard } from "./shopChrome";

/**
 * The centred head of a service page (order tracking, contact): a round badge with an icon, an
 * optional copper eyebrow, the display-size title and an intro at reading width.
 */
export const pageHeroHeader = "mb-3 flex flex-col items-center text-center";

/** The icon badge above the title (decorative). */
export const pageHeroBadge =
  `${surfaceCard} mb-4 grid size-14 place-items-center rounded-full! text-copper [&_svg]:size-6`;

export const pageHeroEyebrow = "m-0 mb-2 text-caption font-semibold tracking-[0.14em] text-copper capitalize";

export const pageHeroTitle =
  "capitalize m-0 font-[family-name:var(--font-display)] text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.1] font-normal tracking-[-0.015em] text-[var(--ink)]";

export const pageHeroIntro = "m-0 mt-3 max-w-measure-44 text-body-sm leading-[1.65] text-[var(--ink-2)]";

/** A titled block on a service page: the small heading of the account panels. */
export const pageHeroCardTitle = "m-0 text-caption font-semibold tracking-[0.12em] text-[var(--ink)] capitalize";
