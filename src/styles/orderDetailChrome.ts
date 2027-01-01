import { productThumb } from "./productCard";

/**
 * The Swiss Arabian order page (account order detail and guest tracking): the progress stepper,
 * the order-at-a-glance strip and the item rows. Sapil keeps its own order pages and the older
 * step classes in accountChrome.
 */

/** Five stops joined by a 2px rail that fills in copper; done stops are solid with a check. */
export const trackSteps =
  "relative m-0 flex list-none items-start p-0 px-6 pt-7 pb-6 max-[599px]:px-3 max-[599px]:pt-6 max-[599px]:pb-12";

export const trackStep = "flex min-w-0 flex-1 flex-col items-center gap-3 text-center";

export const trackStepRail = "flex w-full items-center";

export const trackStepLine =
  "h-0.5 flex-1 rounded-full bg-[var(--line)] data-[on=true]:bg-[var(--copper)] data-[edge=true]:opacity-0";

export const trackStepDot =
  "grid size-9 shrink-0 place-items-center rounded-full border-2 border-[var(--line)] bg-white text-caption font-semibold text-[rgb(33_33_33/0.45)] " +
  "data-[state=done]:border-[var(--copper)] data-[state=done]:bg-[var(--copper)] data-[state=done]:text-white " +
  "data-[state=current]:border-[var(--copper)] data-[state=current]:bg-[var(--copper)] data-[state=current]:text-white " +
  "data-[state=current]:shadow-[0_0_0_5px_rgba(140,68,53,0.14)]";

export const trackStepLabel =
  "max-[599px]:not-data-[state=current]:sr-only max-[599px]:data-[state=current]:absolute max-[599px]:data-[state=current]:inset-x-3 max-[599px]:data-[state=current]:bottom-4 max-[599px]:data-[state=current]:text-center " +
  "text-caption leading-tight text-[rgb(33_33_33/0.5)] data-[state=done]:font-medium data-[state=done]:text-[var(--ink)] data-[state=current]:font-semibold data-[state=current]:text-[var(--copper)]";

/** A fact under the stepper: a small copper icon tile beside its label and value. */
export const trackFactIcon =
  "grid size-9 shrink-0 place-items-center rounded-full bg-[var(--cream-2)] text-[var(--copper)]";

/** Order at a glance, under the title: date, total, delivery and payment in one quiet strip. */
export const orderGlance =
  "mb-5 grid grid-cols-4 overflow-hidden rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] max-[900px]:grid-cols-2";

export const orderGlanceItem =
  "min-w-0 px-5 py-4 max-[599px]:px-4 [&+&]:border-s [&+&]:border-[var(--line)] max-[900px]:[&:nth-child(3)]:border-s-0 max-[900px]:[&:nth-child(n+3)]:border-t";

export const orderGlanceLabel = "m-0 text-caption text-[var(--ink-2)]";

export const orderGlanceValue =
  "m-0 mt-1 text-body-sm leading-snug font-semibold break-words text-[var(--ink)]";

/** Item rows: a larger photo so the bottle reads at a glance. */
export const orderItemThumb = `${productThumb} size-[72px] max-[599px]:size-16`;

export const orderItemRow =
  "flex items-center gap-4 px-6 py-5 max-[599px]:flex-wrap max-[599px]:items-start max-[599px]:gap-x-3.5 max-[599px]:gap-y-2 max-[599px]:px-5 max-[599px]:py-4";

/** On phones the price sits under the item's details, lined up with them, so the name keeps its width. */
export const orderItemPrice = "max-[599px]:basis-full max-[599px]:ps-[78px] max-[599px]:text-start";

/** The order total stands out from the rows above it. */
export const orderGrandTotal =
  "mt-2 border-t border-[var(--line)] pt-4 text-body [&_dt]:font-semibold! [&_dt]:text-[var(--ink)]! [&_dd]:text-title! [&_dd]:leading-tight [&_dd]:font-semibold! [&_dd]:text-[var(--ink)]!";
