import { pillOutline, pillSolid } from "./siteChrome";

/**
 * "Join our team" and "Become a sales partner" (owner, 2026-12-31): the whole form in one white card with
 * as few words as it can do with. Small headings, nothing heavier than regular but the buttons, every
 * choice a dropdown. The light greys of its lines and placeholders are in design2.css (`data-plain-form`).
 */
export const fpPage = "bg-d2-ivory pb-8 text-body-sm leading-5.5 text-d2-espresso md:pb-12";
export const fpTitle = "text-title-sm leading-6.5 font-normal text-balance";
/** The heading of the thanks after sending. */
export const fpHeading = "text-title-sm leading-6.5 font-normal outline-none";
export const fpNote = "text-label leading-5 text-d2-cocoa";

/*
 * The room in the card, one value for each kind of gap: 8px from a label to its field, 22px (24 from
 * tablets) to the next question, 30px between the questions, the optional ones, the consent and Send.
 * A question's own gap stays under it, so an error message pushes the next label down.
 */
export const fpSheet = "rounded-2xl bg-white p-5 md:p-8";
export const fpBlocks = "grid grid-cols-1 gap-7.5";
/** The list of questions; the last row gives its gap back, so the gap between blocks is the same everywhere. */
export const fpFields = "-mb-5.5 grid grid-cols-1 gap-x-6 md:-mb-6 md:grid-cols-2";
/** A group in the list draws no box of its own: a line may hold the last question of one and the first of the next. */
export const fpGroup = "contents [&>div]:pb-5.5 md:[&>div]:pb-6";

/* A question: its label shares a line with the one beside it, so the boxes stay level. The message stands in the
   box's own cell, right under it, also beside a taller box (the CV). */
export const fpField = "row-span-2 grid min-w-0 grid-rows-subgrid gap-y-0";
export const fpFieldWide = `${fpField} md:col-span-full`;
export const fpLabel = "mb-2 block text-caption leading-5 font-normal text-d2-espresso";
export const fpError = "mt-1 flex gap-1.5 text-label leading-5 text-[var(--sa-action-danger)]";
export const fpInput = "block w-full field-box field-text";
export const fpArea = `${fpInput} min-h-20 resize-y py-2.5 leading-normal`;
/** A dropdown's button looks like the text fields beside it. */
export const fpSelect =
  "flex w-full cursor-pointer items-center justify-between gap-2 field-box field-text! text-start";

/** The real tick box or file box covers what is drawn for it, so touch, keyboard and screen readers use it. */
export const fpCover = "absolute inset-0 m-0 size-full cursor-pointer opacity-0";
export const fpTick = "group/tick relative inline-flex size-11 shrink-0 items-center justify-center -ms-2.5";
export const fpTickBox =
  "inline-flex size-5.5 items-center justify-center rounded-[4px] border border-[var(--sa-border-input)] bg-white text-transparent group-hover/tick:border-d2-espresso group-has-checked/tick:border-copper group-has-checked/tick:bg-copper group-has-checked/tick:text-white group-has-focus-visible/tick:outline-2 group-has-focus-visible/tick:outline-offset-3 group-has-focus-visible/tick:outline-copper";

/* A scale: each step is a real radio button under what is drawn. */
export const fpStar =
  "relative inline-flex size-11 items-center justify-center rounded-full text-[var(--sa-border-input)] hover:text-copper data-on:text-copper data-on:[&_path]:fill-current has-focus-visible:outline-2 has-focus-visible:outline-copper";
export const fpScale = "grid grid-cols-6 gap-1.5 sm:grid-cols-11 md:grid-cols-6 lg:grid-cols-11";
export const fpScaleStep =
  "relative inline-flex min-h-11 items-center justify-center rounded-[8px] border border-[var(--sa-border-input)] bg-white text-body-sm hover:border-d2-espresso has-checked:border-copper has-checked:bg-copper has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-copper";

/* A file: one height before and after it is chosen. */
const drop =
  "relative flex min-h-18.5 items-center gap-3 rounded-[10px] border border-dashed bg-white px-3.5 py-3.5 transition-colors data-over:border-solid data-over:border-copper data-over:bg-d2-linen has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-copper";
export const fpDrop = `${drop} border-[var(--sa-border-input)] hover:border-d2-espresso`;
export const fpDropWrong = `${drop} border-[var(--sa-action-danger)]`;
export const fpFile =
  "grid min-h-18.5 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3.5 rounded-[8px] border border-[var(--sa-border-input)] bg-white py-2 ps-4 pe-2";
export const fpFileRemove =
  "inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-d2-cocoa hover:bg-d2-linen hover:text-d2-espresso";

/* Messages. */
/** One line above Send: how many answers are missing; it leads to the first. */
export const fpMissing =
  "inline-flex min-h-11 cursor-pointer items-center gap-1.5 justify-self-start border-0 bg-transparent p-0 text-start text-label leading-5 text-[var(--sa-action-danger)] underline underline-offset-3";
export const fpAlert =
  "flex gap-2 rounded-xl bg-[color-mix(in_srgb,var(--sa-action-danger)_8%,white)] px-3.5 py-2.5 text-label leading-5 outline-none";
export const fpKept = "flex flex-wrap items-center justify-between gap-x-4 rounded-xl bg-d2-linen px-3.5 py-1 text-label leading-5";
const link = "cursor-pointer border-0 bg-transparent p-0 text-copper underline underline-offset-3 hover:text-copper-deep";
/** A link inside a sentence, in the sentence's size. */
export const fpTextLink = link;
export const fpLink = `${link} text-label`;

export const fpSend = pillSolid;
export const fpHome = pillOutline;
