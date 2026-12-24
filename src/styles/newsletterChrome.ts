/**
 * The newsletter confirm / unsubscribe page (NewsletterLinkView): a house photo beside a white
 * card, the site's copper buttons, and small entrance motions that stop for "reduce motion".
 */
import { pill, pillSolid } from "./siteChrome";

export const nlMain =
  "bg-[var(--cream)] px-4 py-8 sm:px-6 md:py-16";

export const nlCard =
  "mx-auto grid w-full max-w-[1040px] overflow-hidden rounded-[4px] bg-white shadow-[0_24px_60px_rgba(60,40,25,0.08)] md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]";

export const nlMedia = "relative aspect-[16/10] overflow-hidden md:aspect-auto md:min-h-[560px]";

export const nlMediaImage =
  "absolute inset-0 size-full object-cover motion-safe:animate-[nl-photo_1.4s_ease-out_both]";

/** Softens the photo's inner edge into the card. */
export const nlMediaShade =
  "absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(255,255,255,0.65))] md:bg-[linear-gradient(90deg,transparent_60%,rgba(255,255,255,0.55))] md:rtl:bg-[linear-gradient(270deg,transparent_60%,rgba(255,255,255,0.55))]";

export const nlCopy = "flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-12 md:px-12";

/** Each stage (ask, done, problem) rises into place when it replaces the last. */
export const nlStage =
  "flex flex-col items-start gap-4 text-start motion-safe:animate-[nl-rise_0.5s_ease-out_both]";

export const nlEyebrow = "m-0 text-caption font-semibold tracking-[0.18em] text-copper uppercase";

export const nlTitle =
  "m-0 font-[family-name:var(--font-display)] text-[clamp(1.6rem,3.2vw,2.3rem)] leading-[1.15] font-normal text-[var(--ink)]";

export const nlBody = "m-0 max-w-measure-46 text-body leading-relaxed text-[var(--ink-2)]";

export const nlQuiet = "m-0 max-w-measure-46 text-body-sm leading-relaxed text-[var(--ink-2)]";

export const nlNote = "m-0 max-w-measure-46 text-caption leading-relaxed text-[var(--ink-2)]";

export const nlPerks = "m-0 grid w-full list-none gap-2.5 p-0 py-1";

export const nlPerk =
  "flex items-center gap-3 border-b border-[var(--line)] pb-2.5 text-body-sm text-[var(--ink)] last:border-b-0 last:pb-0";

export const nlPerkIcon =
  "grid size-9 shrink-0 place-items-center rounded-full bg-[var(--cream)] text-copper";

export const nlActions = "flex w-full flex-wrap items-center gap-3 pt-1";

export const nlPrimary = `${pillSolid} min-h-12 px-7 disabled:cursor-wait disabled:opacity-80 max-[479px]:w-full`;

export const nlSecondary = `${pill} min-h-12 border border-[var(--ink)] bg-transparent px-7 text-[var(--ink)]! hover:bg-[var(--ink)] hover:text-white! disabled:cursor-wait disabled:opacity-70 max-[479px]:w-full`;

export const nlBack =
  "text-body-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4 hover:text-copper";

export const nlSpinner =
  "size-4 shrink-0 rounded-full border-2 border-current border-e-transparent motion-safe:animate-spin";

/** The tick after confirming: the ring draws, then the check. */
export const nlIconBadge = "block size-16 text-copper";

export const nlTickCircle =
  "stroke-current [stroke-width:2] [stroke-dasharray:151] [stroke-dashoffset:0] motion-safe:animate-[nl-ring_0.6s_ease-out_both]";

export const nlTickPath =
  "stroke-current [stroke-width:3] [stroke-linecap:round] [stroke-linejoin:round] [stroke-dasharray:40] [stroke-dashoffset:0] motion-safe:animate-[nl-check_0.4s_0.45s_ease-out_both]";

export const nlProblemBadge =
  "grid size-14 place-items-center rounded-full bg-[var(--cream)] text-copper";

export const nlForm = "flex w-full flex-col items-start gap-3";

export const nlField = "flex w-full max-w-[420px] flex-col gap-1.5 text-caption font-semibold tracking-[0.08em] text-[var(--ink)] uppercase";

export const nlInput =
  "min-h-12 w-full rounded-full border border-[var(--line)] bg-white px-5 text-body font-normal tracking-normal text-[var(--ink)] normal-case outline-none focus:border-copper aria-invalid:border-copper";
