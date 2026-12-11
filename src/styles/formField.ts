/**
 * The site's one text field (QA-51: checkout and sign-in / register had two different fields:
 * 46 vs 43px tall, rounded vs square, UPPERCASE vs sentence-case labels, different placeholders).
 * Account, checkout, order tracking, contact and newsletter forms use these. Colours come from
 * globals.css (--field-line, --field-invalid). Phones: 16px text, so iOS does not zoom in.
 */

/** The label above a field. */
export const fieldLabel =
  "text-caption font-normal tracking-[0.04em] text-[var(--ink-2)] uppercase";

/** The box around an input (and any button inside it, such as "show password"). */
/** Focus: a copper outline and a soft 2px ring, clearly visible from the keyboard (UAE-G374). */
const fieldFocus =
  "focus-within:shadow-[inset_0_0_0_1px_var(--copper)] focus-within:ring-2 focus-within:ring-[var(--copper)]/25";

export const fieldBox = `flex min-h-[46px] items-center rounded-lg bg-transparent shadow-[inset_0_0_0_0.5px_var(--field-line)] ${fieldFocus}`;

/** fieldBox for a field with an error. */
export const fieldBoxInvalid = `flex min-h-[46px] items-center rounded-lg bg-transparent shadow-[inset_0_0_0_1px_var(--field-invalid)] ${fieldFocus}`;

/** The input inside fieldBox. */
export const fieldInput =
  "block min-h-[46px] w-full min-w-0 flex-1 appearance-none border-0 bg-transparent px-3.5 text-body-sm font-normal text-[var(--ink)] shadow-none outline-none ring-0 [font-family:inherit] placeholder:text-[var(--ink)]/50 focus:outline-none focus:ring-0 focus-visible:outline-none max-[767px]:text-body-lg";
