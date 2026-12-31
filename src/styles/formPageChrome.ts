import { pillOutline, pillSolid } from "./siteChrome";

/**
 * The compact "Join our team" and "Become a sales partner" pages (owner, 2026-12-31): small headings,
 * nothing heavier than medium, no lines around cards, tight spacing, every choice a dropdown.
 */

const page = "bg-d2-ivory pb-8 text-body-sm leading-5.5 text-d2-espresso md:pb-12";
/**
 * The page. Fields keep a line of 3:1 on white and cream, darker than the site's sand line, which is too
 * faint once the cards around them have none. The plain form (`fpPlainPage`) has a lighter one.
 */
export const fpPage = `${page} [--sa-border-input:color-mix(in_srgb,var(--ink-2)_68%,white)]`;

export const fpEyebrow = "text-label leading-5 font-medium text-copper";
export const fpPageTitle = "text-title leading-7 font-normal text-balance md:text-title-lg md:leading-8";
export const fpHeading = "text-title-sm leading-6.5 font-normal outline-none";
/**
 * The plain form (owner, 2026-12-31: less text, smaller headings). The light greys of its lines and
 * placeholders are set in design2.css (`data-plain-form`).
 */
export const fpPlainPage = page;
/*
 * Its room (owner, 2026-12-31: "too congested"), one value for each kind of gap: 8px from a label to its
 * field, 22px (24 from tablets) to the next question, 30px between the questions, the optional ones, the
 * consent and Send. A question's own gap stays under it, so an error message pushes the next label down.
 */
export const fpPlainSheet = "rounded-2xl bg-white p-5 md:p-8";
export const fpPlainBlocks = "grid grid-cols-1 gap-7.5";
/** The list of questions; the last row gives its gap back, so the gap between blocks is the same everywhere. */
export const fpPlainFields = "-mb-5.5 grid grid-cols-1 gap-x-6 md:-mb-6 md:grid-cols-2";
/** A group in the list draws no box of its own: a line may hold the last question of one and the first of the next. */
export const fpPlainGroup = "contents [&>div]:pb-5.5 md:[&>div]:pb-6";
export const fpPlainTitle = "text-title-sm leading-6.5 font-normal text-balance";
/** "Optional details", the only title between the plain form's questions. */
export const fpPartTitle = "text-body leading-5.5 font-normal outline-none";
/** One line above Send: how many answers are missing; it leads to the first. */
export const fpMissing =
  "inline-flex min-h-11 cursor-pointer items-center gap-1.5 justify-self-start border-0 bg-transparent p-0 text-start text-label leading-5 text-[var(--sa-action-danger)] underline underline-offset-3";
export const fpSmallHeading = "text-body-sm leading-5.5 font-medium";
export const fpNote = "text-label leading-5 text-d2-cocoa";
export const fpSheet = "rounded-2xl bg-white p-4 md:p-6";
export const fpLinen = "rounded-2xl bg-d2-linen p-4 md:p-5";

/* The questions: label, box and message share their lines with the field beside them, so the boxes stay level. */
export const fpFields = "grid grid-cols-1 gap-x-4";
export const fpFieldsTwo = `${fpFields} md:grid-cols-2`;
export const fpField = "row-span-3 grid min-w-0 grid-rows-subgrid gap-y-0 pb-3";
export const fpFieldWide = `${fpField} md:col-span-full`;
export const fpLabel = "mb-1 block text-label leading-5 font-medium text-d2-espresso";
export const fpPlainLabel = "mb-2 block text-label leading-5 font-normal text-d2-espresso";
export const fpError = "mt-1 flex gap-1.5 text-label leading-5 text-[var(--sa-action-danger)]";
/** A dropdown's button looks like the text fields beside it. */
export const fpSelect =
  "flex w-full cursor-pointer items-center justify-between gap-2 field-box field-text! text-start";
/** In the plain form: the same air above and under the words, and one height before and after a file is chosen. */
export const fpPlainDrop = "min-h-18.5 py-3.5!";
export const fpDrop =
  "relative flex min-h-13 items-center gap-3 rounded-[10px] border border-dashed border-[var(--sa-border-input)] bg-white px-3.5 py-1.5 transition-colors hover:border-d2-espresso data-over:border-solid data-over:border-copper data-over:bg-d2-linen has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-copper";

/* Messages. */
export const fpAlert =
  "flex gap-2 rounded-xl bg-[color-mix(in_srgb,var(--sa-action-danger)_8%,white)] px-3.5 py-2.5 text-label leading-5 outline-none";
export const fpKept = "flex flex-wrap items-center justify-between gap-x-4 rounded-xl bg-d2-linen px-3.5 py-1 text-label leading-5";
export const fpLink =
  "cursor-pointer border-0 bg-transparent p-0 text-label text-copper underline underline-offset-3 hover:text-copper-deep";

export const fpNext = pillSolid;
export const fpBack = pillOutline;
