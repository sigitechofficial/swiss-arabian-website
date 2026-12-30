/**
 * The site's one text field (QA-51: checkout and sign-in / register had two different fields:
 * 46 vs 43px tall, rounded vs square, UPPERCASE vs sentence-case labels, different placeholders).
 * The look itself is the field-box / field-text / field-label utilities in globals.css (QA-74),
 * shared with checkout's fields, the phone field and the custom select.
 */

/** The label above a field. */
export const fieldLabel = "field-label";

/** The box around an input (and any button inside it, such as "show password"). */
export const fieldBox = "flex items-center field-box";

/** fieldBox for a field with an error. */
export const fieldBoxInvalid = `${fieldBox} border-[var(--sa-action-danger)]!`;

/** The input inside fieldBox. */
export const fieldInput =
  "block min-h-[46px] w-full min-w-0 flex-1 appearance-none border-0 bg-transparent field-text shadow-none outline-none ring-0 focus:outline-none focus:ring-0 focus-visible:outline-none";

/** The phone field's country button (a button, so `!` beats `.landing button`'s colour and font). */
export const fieldPhoneCountry = "flex cursor-pointer items-center gap-2 field-box field-text! px-3!";

/**
 * The phone field's number box. `w-full` beside `flex-1`: without a width of its own a form's grid
 * reserves the input's natural 20 letters and grows wider than a phone (799).
 */
export const fieldPhoneNumber = "w-full min-w-0 flex-1 field-box field-text";
