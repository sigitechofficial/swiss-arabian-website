/** Product page reviews section (Option C: stats column + reviews in 3 columns). */

import { pillOutline } from "./siteChrome";
import { tapAreaOverlay } from "./tapArea";

/*
 * Two columns that never share rows: the stats beside the reviews. The reviews' toolbar, cards and
 * foot are their own block, so the stats column's height never stretches the toolbar row (an empty
 * band above a lone review) or a card (owner, Azure dev 2026-12-18: "see the space above review").
 */
export const rvGrid =
  "grid grid-cols-1 gap-5 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] min-[900px]:items-stretch";

/** The reviews' side: toolbar, the cards, the foot. */
export const rvMain = "flex min-w-0 flex-col gap-5";

/** The review cards: three to a row on wide screens, each row as tall as its tallest card. Phones: 8px apart (owner, 2026-12-26). */
export const rvCards = "grid grid-cols-1 gap-5 max-[767px]:gap-2 min-[900px]:grid-cols-3";

export const rvSummary =
  "flex flex-col self-start rounded-[8px] border border-[#e6dccb] bg-[#fffdf8] px-[22px] pt-[22px] pb-5";

export const rvAvg = "flex items-baseline gap-2.5";
export const rvAvgNum =
  "font-[family-name:var(--font-display)] text-[3.2rem] leading-none font-light tracking-[-0.02em]";
export const rvCount =
  "mt-2 mb-[18px] text-caption leading-[1.55] text-[var(--ink-2,#5b5148)]";

export const rvBars = "mb-[18px] grid gap-2";
export const rvBar =
  "grid cursor-pointer grid-cols-[28px_1fr_22px] items-center gap-2.5 border-0 bg-transparent p-0 text-start text-caption text-[var(--ink,#241f1b)] disabled:cursor-default";
export const rvBarOn = "font-semibold text-copper!";
export const rvBarTrack = "h-1.5 overflow-hidden rounded-full bg-[#ece3d2]";
export const rvBarFill = "block h-full rounded-full bg-[var(--gold,#b98a4b)]";
export const rvBarN = "text-end text-[var(--ink-2,#5b5148)]";

export const rvNote =
  "mt-auto pt-3.5 text-caption leading-[1.6] text-[var(--ink-2,#5b5148)]";

export const rvTools =
  "flex flex-wrap items-center justify-between gap-3 border-b border-[#e6dccb] pb-3.5";
export const rvChips = "flex flex-wrap gap-2";
export const rvChip =
  "cursor-pointer rounded-full border border-[var(--line,#d9ccb4)] bg-transparent px-3.5 py-[7px] text-caption tracking-[0.03em] whitespace-nowrap text-[var(--ink,#241f1b)] hover:border-[var(--ink,#241f1b)]";
export const rvChipOn =
  "border-[var(--ink,#241f1b)]! bg-[var(--ink,#241f1b)]! text-white!";
export const rvSort =
  "flex items-center gap-2 text-caption whitespace-nowrap text-[var(--ink-2,#5b5148)]";

/** The review sort's button (shared Select): the small pill it had as a select. */
export const rvSortTrigger =
  "inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--line,#d9ccb4)] bg-[#fffdf8] px-3 py-1.5 text-caption text-[var(--ink,#241f1b)] [font-family:inherit] focus-visible:border-copper focus-visible:outline-none aria-expanded:border-copper";

export const rvCard =
  "flex min-w-0 flex-col gap-2 rounded-[8px] bg-[#f3f0ea] px-[18px] pt-[18px] pb-3.5";
export const rvCardTop = "flex items-center justify-between gap-2";
export const rvDate = "text-caption text-[var(--ink-2,#5b5148)]";
export const rvTitle = "m-0 mt-0.5 text-body font-medium";
export const rvBody =
  "m-0 line-clamp-6 text-label leading-[1.55] break-words whitespace-pre-line";
export const rvReply =
  "rounded-e-md border-s-2 border-copper bg-[#fffdf8] px-2.5 py-2 text-caption leading-[1.5] text-[var(--ink-2,#5b5148)]";
export const rvReplyLabel =
  "mb-0.5 block text-caption font-semibold tracking-[0.1em] text-[var(--ink,#241f1b)] uppercase";
export const rvReplyText = "line-clamp-2";
/** Customer photos on a review card: small square thumbnails, last one shows "+N". */
export const rvPhotos = "flex flex-wrap gap-1.5";
export const rvPhoto =
  "relative size-14 cursor-pointer overflow-hidden rounded-sm border border-[#e4dccd] bg-[#f6f1e8] p-0";
export const rvPhotoImg = "size-full object-cover";
export const rvPhotoMore =
  "absolute inset-0 flex items-center justify-center bg-black/45 text-caption font-semibold text-white";
/** Photos in the review dialog: full width, natural height, scroll if many. */
export const rvDialogPhotos = "mt-4 grid gap-2";
export const rvDialogPhoto =
  "max-h-[60vh] w-full rounded-sm bg-[#f6f1e8] object-contain";
export const rvMore =
  "cursor-pointer self-start border-0 bg-transparent p-0 text-caption text-copper underline underline-offset-[3px]";
/** "Translated · Show Original" under a translated review. */
export const rvTranslated = "m-0 text-caption text-[var(--ink-2)]";
/** The product a review is about, on the all-reviews page: its picture and name, one link. */
export const rvAbout =
  "flex min-w-0 items-center gap-2.5 text-caption font-medium text-[var(--ink)]";
export const rvAboutLink = "group/about hover:text-copper";
export const rvAboutImage = "size-11 flex-none rounded-[8px] bg-white object-cover";
export const rvAboutName = "line-clamp-2 min-w-0 capitalize group-hover/about:underline";
/** Holds the product and the reviewer at the card's foot, however short the review. */
export const rvAboutFoot = "mt-auto pt-1 [&+*]:mt-0";
export const rvWho =
  "mt-auto flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t border-[#e4dccd] pt-2 text-caption font-medium text-[var(--ink-2,#5b5148)]";
/** The tick is small; the area that takes a press is larger (`tapAreaOverlay`). */
export const rvVerifiedButton =
  `${tapAreaOverlay} group/tick inline-grid flex-none cursor-pointer appearance-none place-items-center rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper`;
/** Its words, in a small box above it. */
export const rvVerifiedTip =
  "pointer-events-none invisible absolute start-1/2 bottom-[calc(100%+6px)] z-10 -translate-x-1/2 rounded-[8px] bg-[var(--ink)] px-2 py-1 text-caption font-medium whitespace-nowrap text-white opacity-0 transition-opacity duration-150 group-hover/tick:visible group-hover/tick:opacity-100 group-focus-visible/tick:visible group-focus-visible/tick:opacity-100 rtl:translate-x-1/2";
export const rvVerifiedTipOpen = "visible! opacity-100!";
export const rvVerifiedDot =
  "grid size-4 flex-none place-items-center rounded-full bg-[#2e6b3f] text-white [&_svg]:size-2.5";

/**
 * "Showing 3 of 7" and "View more reviews": centred under the cards on phones; from 900px at the
 * end of the row, level with the bottom of the summary box beside it (owner, 2026-12-29).
 */
export const rvFoot =
  "pt-2 text-center min-[900px]:mt-auto min-[900px]:flex min-[900px]:items-center min-[900px]:justify-end min-[900px]:gap-4 min-[900px]:pt-0";
export const rvFootCount =
  "mb-2.5 text-caption text-[var(--ink-2,#5b5148)] min-[900px]:mb-0";
/** The smaller outline button beside the count. */
export const rvMoreBtn = `${pillOutline} min-h-9! px-4! py-1.5!`;

export const rvBtn =
  "inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full border-0 bg-copper px-6 text-caption font-medium tracking-[0.08em] text-white capitalize hover:bg-copper-deep disabled:opacity-60";
/** The site's own copper outline button, filled copper on hover (owner, 2026-12-26: it was black, unlike the rest). */
export const rvBtnLine = pillOutline;

export const rvEmpty =
  "rounded-lg border border-dashed border-[var(--line,#d9ccb4)] bg-[#fffdf8] px-6 py-8 text-center text-body-sm leading-[1.6] text-[var(--ink-2,#5b5148)]";

/* Read more (dialog) */
export const rvDialogBody =
  "m-0 text-body leading-[1.75] break-words whitespace-pre-line";

/* Write a review (side panel) */
export const rvPanel =
  "flex h-full w-[min(520px,100vw)] flex-col overflow-y-auto bg-[var(--cream,#faf6ee)] text-[var(--ink,#241f1b)]";
export const rvPanelHead =
  "flex items-start gap-4 border-b border-[#e6dccb] px-7 pt-7 pb-5";
export const rvPanelTitle =
  "m-0 mt-1 font-[family-name:var(--font-display)] text-title-lg leading-[1.15] font-light";
export const rvPanelBody = "grid gap-[18px] px-7 py-6";
export const rvPick = "flex items-center gap-0.5";
export const rvPickStar =
  "size-10 cursor-pointer border-0 bg-transparent p-0 text-title-lg leading-none";
/** Separate on/off colours (one class each) so the filled stars always win. */
export const rvPickStarOn = "text-[var(--gold,#b98a4b)]!";
export const rvPickStarOff = "text-[var(--line,#d9ccb4)]!";
export const rvPickLabel = "ms-2.5 text-caption text-[var(--ink-2,#5b5148)]";
export const rvHint =
  "mt-1 flex justify-between text-caption text-[var(--ink-2,#5b5148)]";
export const rvErr = "text-caption text-[#b42318]";
export const rvSmall = "text-caption leading-[1.6] text-[var(--ink-2,#5b5148)]";
