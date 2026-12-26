import { pillOutline, pillSolid } from "./siteChrome";

/**
 * "Join our team" and "Become a sales partner" (Design 2 pages): a white sheet over the banner's edge,
 * its pages listed beside it on laptops and as a line of bars on phones. Fields are the site's own
 * (formField.ts).
 */
export const wfSheet = "relative -mt-7 rounded-[8px] border border-d2-line bg-white md:-mt-14";

/** Above the heading: where the reader is and, on the first page, what must be answered. */
export const wfHead = "md:flex md:flex-wrap md:items-baseline md:justify-between md:gap-x-4";

/** Laptops: the list of pages beside the questions. */
export const wfSheetWithRail = `${wfSheet} lg:grid lg:grid-cols-[19rem_minmax(0,1fr)]`;

/* The list of pages (laptops). */
export const wfRail =
  "hidden flex-col rounded-s-[8px] border-e border-d2-line bg-d2-ivory px-8 py-6 lg:flex";
/** The room the list follows the reader in: it ends above the note, so the two never overlap. */
export const wfRailRoom = "flex-1";
export const wfRailTop = "sticky top-[calc(var(--site-header-h,9.25rem)+1.5rem)]";
export const wfEyebrow = "text-label leading-[1.4] font-medium text-copper";
export const wfSteps = "mt-3 divide-y divide-d2-line";
export const wfStep =
  "grid min-h-14 w-full grid-cols-[2.25rem_minmax(0,1fr)] items-center py-1.5 text-start text-body text-d2-cocoa";
export const wfStepButton = `${wfStep} group/step cursor-pointer border-0 bg-transparent`;
export const wfStepNumber = "text-title-lg leading-none font-light";
export const wfStepAnswer = "block truncate text-start text-label text-d2-cocoa";
export const wfRailFoot = "grid justify-items-start gap-1 pt-6 text-label text-d2-cocoa";

/* The questions. */
export const wfPanel = "min-w-0 px-5 pt-5 md:px-8 md:pt-6 lg:px-10";
export const wfBars = "mb-4 flex gap-1.5 lg:hidden";
export const wfBar = "h-[3px] flex-1 rounded-full bg-d2-linen transition-colors aria-[current]:bg-copper";
export const wfIntro = "mt-1.5 max-w-150 text-body leading-normal md:text-body-lg text-d2-cocoa lg:max-w-none";
export const wfNote = "text-label text-d2-cocoa max-md:hidden";
export const wfFields = "mt-4 grid grid-cols-1 gap-x-5 gap-y-4.5 md:grid-cols-2";
export const wfLabel = "mb-1.5 block text-body-sm leading-[1.4] font-medium text-d2-espresso";
export const wfHelp = "-mt-0.5 mb-2 text-label text-d2-cocoa";
export const wfError = "mt-2 flex gap-1.5 text-label leading-normal text-[var(--sa-action-danger)]";
export const wfInput = "block w-full field-box field-text";
export const wfArea = `${wfInput} min-h-20 resize-y py-2.5 leading-normal`;
export const wfLink =
  "cursor-pointer border-0 bg-transparent p-0 text-copper underline underline-offset-3 hover:text-copper-deep";

/* Choices: the real radio or tick box covers its label, so touch, keyboard and screen readers use it. */
export const wfChoiceInput = "absolute inset-0 m-0 size-full cursor-pointer opacity-0";
const wfFocus = "has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-copper";
export const wfCards = "grid gap-2.5 md:grid-cols-2 lg:grid-cols-3";
export const wfCard = `group/card relative grid min-h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-[8px] border border-d2-line bg-white px-3 py-2 transition-colors hover:border-d2-cocoa has-checked:border-copper has-checked:bg-d2-ivory has-checked:shadow-[inset_0_0_0_1px_var(--copper)] ${wfFocus} lg:grid-cols-[auto_minmax(0,1fr)]`;
export const wfCardName = "block text-body-sm leading-[1.35] font-medium text-d2-espresso";
export const wfCardNote = "mt-0.5 block text-label leading-[1.45] text-d2-cocoa";
/** Laptops show three cards a row: there the mark sits on the chosen card's corner, so its words keep the width. */
export const wfCardMark =
  "inline-flex size-5.5 items-center justify-center rounded-full border border-[var(--sa-border-input)] text-transparent group-has-checked/card:border-copper group-has-checked/card:bg-copper group-has-checked/card:text-white lg:absolute lg:-end-2 lg:-top-2 lg:opacity-0 lg:group-has-checked/card:opacity-100";
export const wfPills = "flex flex-wrap gap-2";
export const wfPill = `group/pill relative inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--sa-border-input)] bg-white px-4.5 py-2 text-body-sm leading-[1.35] text-d2-espresso transition-colors hover:border-d2-espresso has-checked:border-copper has-checked:bg-copper has-checked:text-white ${wfFocus}`;
export const wfPillBox =
  "inline-flex size-4.5 shrink-0 items-center justify-center rounded-[4px] border border-[var(--sa-border-input)] text-transparent group-has-checked/pill:border-white group-has-checked/pill:bg-white group-has-checked/pill:text-copper";
export const wfTick =
  "group/tick relative inline-flex size-11 shrink-0 items-center justify-center -ms-2.5";
export const wfTickBox =
  "inline-flex size-5.5 items-center justify-center rounded-[4px] border border-[var(--sa-border-input)] bg-white text-transparent group-hover/tick:border-d2-espresso group-has-checked/tick:border-copper group-has-checked/tick:bg-copper group-has-checked/tick:text-white group-has-focus-visible/tick:outline-2 group-has-focus-visible/tick:outline-offset-3 group-has-focus-visible/tick:outline-copper";

/* A file. */
export const wfDrop = `relative flex min-h-16 items-center gap-3.5 rounded-[8px] border border-dashed border-[var(--sa-border-input)] bg-d2-ivory px-4 py-2.5 transition-colors hover:border-d2-espresso data-over:border-solid data-over:border-copper data-over:bg-d2-linen ${wfFocus}`;
export const wfFile =
  "grid min-h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3.5 rounded-[8px] border border-copper py-2 ps-4 pe-2";
export const wfFileRemove =
  "inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-d2-cocoa hover:bg-d2-linen hover:text-d2-espresso";

/* Messages in the form. */
export const wfKept = "mt-5 flex flex-wrap justify-between gap-x-4 gap-y-1.5 rounded-[8px] bg-d2-linen px-4 py-3.5 text-body-sm";
export const wfProblems =
  "mt-5 rounded-[8px] border border-[color-mix(in_srgb,var(--sa-action-danger)_35%,transparent)] bg-[color-mix(in_srgb,var(--sa-action-danger)_5%,white)] px-4 py-3.5 text-body-sm";

/* The last page. */
export const wfReviewPart = "border-t border-d2-line py-5";
export const wfReviewRow = "grid gap-0.5 py-1.75 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-baseline md:gap-6";

/* The buttons: at the bottom of the screen while the questions scroll. */
export const wfActions =
  "sticky bottom-0 z-2 -mx-5 mt-4 flex gap-2.5 rounded-b-[8px] border-t border-d2-line bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:-mx-8 md:justify-between md:px-8 lg:-mx-10 lg:rounded-es-none lg:px-10";
export const wfNext = `${pillSolid} min-h-12! flex-1 max-md:px-3! md:ms-auto md:min-w-52 md:flex-none`;
export const wfBack = `${pillOutline} min-h-12! max-md:w-12 max-md:px-0! md:px-6`;

/* Sent. */
export const wfSent = "mx-auto flex max-w-145 flex-col items-center px-5 py-10 text-center md:py-18";
export const wfSentMark = "mb-5 inline-flex size-16 items-center justify-center rounded-full border border-copper text-copper";
export const wfReceipt = "mt-7 mb-4 w-full divide-y divide-d2-line border-y border-d2-line text-start";
/** A name and its answer: one under the other on phones, side by side from tablets. */
export const wfReceiptRow = "grid gap-0.5 py-3.5 md:flex md:justify-between md:gap-6";
