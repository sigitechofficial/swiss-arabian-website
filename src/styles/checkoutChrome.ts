import { photoCorner, productThumb, tileGround } from "./productCard";
import { pageHeadSpace, surfaceCard, surfaceCardPad } from "./shopChrome";
/** Tailwind classes for checkout, confirmation, tracking, and form fields. */

export const checkoutHead = pageHeadSpace;

export const checkoutSummaryToggle =
  "group mb-4 hidden w-full cursor-pointer items-center justify-between gap-3 rounded-[8px] border border-[var(--line,#d9ccb4)] bg-white px-4 py-3.5 text-label! font-medium! text-[var(--ink,#241f1b)]! aria-expanded:mb-0 aria-expanded:rounded-b-none aria-expanded:border-copper max-[860px]:flex max-[860px]:order-1 max-[860px]:box-border";

export const checkoutSummaryToggleTotal =
  "ms-auto inline-flex items-center gap-2 tabular-nums";

export const checkoutSummaryChevron =
  "inline-block size-[0.55rem] translate-y-[-0.1em] rotate-45 border-e-[1.5px] border-b-[1.5px] border-current transition-transform duration-200 ease-linear group-aria-expanded:translate-y-[0.15em] group-aria-expanded:rotate-[225deg]";

export const checkoutLayout =
  "grid grid-cols-[minmax(0,1.4fr)_minmax(280px,420px)] items-start gap-[clamp(28px,4vw,48px)] pt-0 pb-[clamp(3rem,6vw,5rem)] max-[860px]:flex max-[860px]:flex-col max-[860px]:items-stretch max-[860px]:gap-0";

/** After payment the success view replaces the form: same bottom gap above the footer. */
export const checkoutSuccessLayout = "flex flex-col gap-6 pb-[clamp(3rem,6vw,5rem)]";

export const checkoutForm =
  "flex flex-col gap-2 max-[860px]:order-3 max-[860px]:w-full";

export const stripePayForm = "gap-4";

export const cbox =
  `rounded-[8px] bg-white ${surfaceCardPad}`;

/**
 * A checkout section's heading, "Your Order" included: medium weight (owner, 2026-12-29), 15px (owner, 2026-12-31), with
 * no line under it (owner, 2026-12-26).
 */
const checkoutHeading =
  "[&_h2]:m-0 [&_h2]:font-[family-name:var(--font-display)] [&_h2]:text-body [&_h2]:leading-tight [&_h2]:font-medium [&_h2]:tracking-[0.01em] [&_h2]:text-[var(--ink,#241f1b)] [&_h2]:capitalize";

export const cboxHead = `mb-3 flex items-center gap-3.5 ${checkoutHeading}`;

export const stripePayHead = "flex-wrap";

export const cboxNum =
  "grid size-7 shrink-0 place-items-center rounded-full bg-copper font-[family-name:var(--font-display)] text-caption font-medium text-white!";

export const stripePayNum = "text-caption";

export const cboxBody = "flex flex-col gap-3.5";

export const cboxGrid =
  "grid grid-cols-2 gap-x-4 gap-y-3.5 max-[767px]:grid-cols-1";

/** The delivery and bill-to fields: 6 columns, each field's share from `fieldWidths`. */
export const addressGrid = "grid grid-cols-6 gap-x-4 gap-y-3.5";

// The site's one text field, the same as styles/formField.ts (QA-51): colours from --field-line /
// --field-invalid, a copper outline while typing.
export const fld =
  "flex flex-col gap-1.5 text-label font-normal text-[var(--ink)] [&>span]:field-label [&_input:not([type=checkbox])]:field-box [&_input:not([type=checkbox])]:field-text [&_select]:field-box [&_select]:field-text [&_textarea]:field-box [&_textarea]:field-text [&_textarea]:py-3 [&_input[type=checkbox]]:size-[18px] [&_input[type=checkbox]]:min-h-[18px] [&_input[type=checkbox]]:p-0 [&_input[type=checkbox]]:accent-copper";

export const fldFull = `${fld} col-span-full`;

/** A dropdown in a checkout form (shared Select / Combobox): the label as `fld`'s, the button as its inputs. */
export const fldSelectRoot = "flex flex-col gap-1.5";
export const fldSelectLabel = "field-label";
export const fldSelectTrigger =
  "flex w-full cursor-pointer items-center justify-between gap-2 text-start field-box field-text";

export const fldCheck =
  `${fld} flex-row items-center gap-2.5 font-medium [&>input]:shrink-0 [&>span]:text-body-sm! [&>span]:tracking-normal! [&>span]:text-[var(--ink,#241f1b)]! [&>span]:normal-case!`;

export const fldHint =
  "text-caption font-normal tracking-normal text-[var(--ink-2,#5b5148)] normal-case";

export const fldSelect = "relative [&_select]:w-full [&_select]:cursor-pointer [&_select]:appearance-none [&_select]:pe-9 [&_b]:pointer-events-none [&_b]:absolute [&_b]:top-1/2 [&_b]:inset-e-3.5 [&_b]:-translate-y-1/2 [&_b]:text-[var(--ink-2,#5b5148)]";

// The column may not outgrow the box: a long address in a pickup point would widen every option on a phone.
export const payOptions = "mb-4 grid grid-cols-[minmax(0,1fr)] gap-2.5 last:mb-0";

export const payOpt =
  "grid cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-3 rounded-[10px] border border-[var(--line,#d9ccb4)] bg-white px-4 py-3.5 transition-[border-color,background] duration-300 hover:border-[var(--ink-2,#5b5148)] has-[:checked]:border-copper has-[:checked]:bg-[rgba(140,68,53,0.04)] [&_input]:accent-copper";

export const payOptActive = "border-copper bg-[rgba(140,68,53,0.04)]";

export const payOptDisabled = "pointer-events-none cursor-not-allowed opacity-55";

export const payOptTitle = "block text-label font-medium text-[var(--ink,#241f1b)]";

export const payOptNote = "block text-caption text-[var(--ink-2,#5b5148)]";

/**
 * A chosen payment option's panel (card form, Tabby, Tamara). From tablets it lines up with the
 * option's title after the radio; on phones it keeps a slim 8px inset, so the card form and
 * Tabby get the box's width (QA-40: the 48px indent left Paymob ~277px of a 341px card; owner
 * review 2026-12-13: at 16px Paymob still cut the card number and Tabby, needing 320px, pushed
 * the page sideways).
 */
export const payOptPanel = "px-4 pb-4 ps-12 max-[767px]:px-2";

export const payOptBadge =
  "text-caption font-medium tracking-[0.04em] text-copper uppercase";

/** Why a payment method is missing from the list, above it. */
export const payCodNote = "m-0 text-label text-[var(--ink-2)]";
export const payMockNote = "mt-3 mb-0 text-label text-[var(--ink-2,#5b5148)] italic";

const ctaShared =
  "inline-flex min-h-14 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border px-4 font-[family-name:var(--font-display)]! text-label! font-medium! tracking-[0.02em] capitalize no-underline transition-[background,border-color,color] duration-[var(--dur,0.4s)] ease-[var(--ease,ease)] disabled:cursor-not-allowed disabled:opacity-55 [&_b]:font-normal [&_b]:text-inherit relative overflow-hidden aria-busy:cursor-progress aria-busy:opacity-100";

export const checkoutCta =
  `${ctaShared} border-copper bg-copper text-white! hover:border-copper-deep hover:bg-copper-deep hover:text-white!`;

export const checkoutCtaGhost =
  `${ctaShared} border-copper bg-transparent text-copper! hover:border-copper hover:bg-copper hover:text-white!`;

/** A state page's single button: as wide as its words, not a full-width bar (owner, 2026-12-29). */
export const checkoutCtaInline = "mx-auto w-auto! min-h-11! px-8";

export const stripePayCta = "mt-1.5";

export const checkoutLegal =
  "m-0 text-center text-caption leading-[1.6] text-[var(--ink-2,#5b5148)] [&_a]:text-copper";

/** Scrolls with the page (not sticky) so the whole order reads top to bottom. */
/** Desktop: stays in view while the shopper fills the left column (Azure dev QA-5); only the item list scrolls inside it, so the totals stay in view (QA-73). */
export const checkoutSummary =
  `${surfaceCard} ${surfaceCardPad} min-[861px]:sticky min-[861px]:top-6 min-[861px]:flex min-[861px]:flex-col max-[860px]:static max-[860px]:order-2 max-[860px]:hidden max-[860px]:w-full max-[860px]:max-w-none max-[860px]:box-border ${checkoutHeading}`;

/** `block!` so it beats the summary's own `max-[860px]:hidden` (same variant, same property). */
export const checkoutSummaryOpen =
  "max-[860px]:mt-0 max-[860px]:mb-5 max-[860px]:block! max-[860px]:rounded-t-none max-[860px]:border-t-0";

/**
 * Bag checkout on phones: the summary card is always shown under its toggle, so the promo code and
 * gift card fields are never folded away (user, 2026-12-15); only the items and totals fold
 * (checkoutSummaryFold).
 */
export const checkoutSummaryShown =
  "max-[860px]:mt-0 max-[860px]:mb-5 max-[860px]:block! max-[860px]:rounded-t-none max-[860px]:border-t-0";

/** The toggle sits on the always-shown summary card, open or not. */
export const checkoutSummaryToggleAttached = "max-[860px]:mb-0! max-[860px]:rounded-b-none";

/** What folds on phones while the summary is closed: the items and the totals. */
export const checkoutSummaryFold = "max-[860px]:hidden";

/** The code fields while the rest is folded: the last one ends the card, without its divider. */
export const checkoutSummaryCodesClosed =
  "max-[860px]:[&>*:last-child]:mb-0 max-[860px]:[&>*:last-child]:border-b-0 max-[860px]:[&>*:last-child]:pb-0";

/** Stripe payment shows the summary under the form; it is not collapsible. */
export const stripePaySummary = "max-[860px]:mt-5 max-[860px]:block!";

/** Every line in full — the summary scrolls with the page, so no inner scroll box. */
export const checkoutLines = "flex flex-col";

/** The item list's frame in the summary: shrinks to fit the column, never under about two lines. */
export const checkoutLinesFrame = "mb-4 border-b border-[var(--line,#d9ccb4)]";

/** Same row rhythm as the bag drawer: 76px image, name and price on one line, 16px vertical padding. */
export const coline =
  "grid min-w-0 grid-cols-[76px_minmax(0,1fr)] items-start gap-3.5 border-b border-[rgb(33_33_33/0.06)] py-4 last:border-b-0";

export const colineMedia =
  `${tileGround} ` +
  `relative grid size-[76px] place-items-center overflow-visible ${photoCorner} bg-[var(--cream-2,#f3ebda)] [&_img]:block [&_img]:size-full [&_img]:rounded-[inherit] [&_img]:object-contain [&_b]:absolute [&_b]:-top-1.5 [&_b]:-inset-e-1.5 [&_b]:z-[1] [&_b]:grid [&_b]:h-[18px] [&_b]:min-w-[18px] [&_b]:place-items-center [&_b]:rounded-full [&_b]:bg-copper [&_b]:px-1 [&_b]:text-caption [&_b]:font-medium [&_b]:text-white [&_b]:shadow-[0_0_0_1.5px_#fff]`;

export const colineBody = "flex min-w-0 flex-col gap-1.5";

export const colineTop = "flex min-w-0 items-start justify-between gap-3";

export const colineName =
  "m-0 min-w-0 text-label leading-[1.35] font-medium break-words text-[var(--ink,#1a1512)] line-clamp-2";

export const colineMeta = "m-0 text-caption leading-snug text-[var(--ink-2)]";

export const colineNote = "m-0 text-caption leading-snug text-[var(--copper,#8c4435)]";

/** Bundle label as tags, same as the bag drawer. */

export const colinePrice =
  "m-0 shrink-0 text-body-sm leading-none font-medium whitespace-nowrap text-[var(--copper,#8c4435)]";

export const checkoutTotals =
  "m-0 mb-3 [&>div]:flex [&>div]:justify-between [&>div]:gap-3 [&>div]:py-1.5 [&>div]:text-label [&_dt]:m-0 [&_dt]:font-normal [&_dt]:text-[var(--ink-2,#5b5148)] [&_dd]:m-0 [&_dd]:font-normal [&_dd]:text-[var(--ink,#241f1b)]";

/** The Total: one step above its rows (label) and never bold. */
export const checkoutTotalsLine =
  "mt-2 border-t border-[var(--line,#d9ccb4)] pt-3.5 text-body-sm! font-medium [&_dd]:text-body-sm [&_dd]:font-medium! [&_dd]:text-[var(--ink,#1a1512)]! [&_dt]:font-medium! [&_dt]:text-[var(--ink,#1a1512)]!";

export const checkoutAddons = "m-0 mb-4";

export const checkoutAddonsTitle =
  "m-0 mb-2.5 text-caption font-bold tracking-[0.04em] text-[var(--ink,#241f1b)] capitalize";

export const checkoutAddon =
  "grid grid-cols-[44px_1fr_auto] items-center gap-2.5 py-1.5";

export const checkoutAddonMedia =
  `${tileGround} grid size-11 shrink-0 place-items-center overflow-hidden ${photoCorner} bg-[var(--cream-2,#f3ebda)] [&_img]:size-full [&_img]:object-contain`;

export const checkoutAddonName =
  "m-0 text-caption font-medium tracking-normal text-[var(--ink,#241f1b)]";

export const checkoutAddonPrice =
  "mt-0.5 mb-0 text-caption font-normal text-[var(--ink-2,#5b5148)]";

export const checkoutAddonAdd =
  "cursor-pointer rounded-full border border-[var(--line,#d9ccb4)] bg-white px-2.5 py-[5px] text-caption! font-medium! tracking-normal whitespace-nowrap text-[var(--ink,#241f1b)]! [font-family:inherit]! hover:border-copper hover:text-copper! disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[var(--line,#d9ccb4)] disabled:hover:text-[var(--ink,#241f1b)]!";

/** The line and space under a row part it from the next row; after the last one the page's own gap is enough. */
export const checkoutMiss =
  "mb-4 border-b border-[var(--line,#d9ccb4)] pb-3 last:mb-0 last:border-b-0 last:pb-0";

export const checkoutMissHead = "mb-2 flex items-center justify-between gap-3";

export const checkoutMissTitle =
  "m-0 text-caption font-bold tracking-[0.04em] text-[var(--ink,#241f1b)] capitalize";

export const checkoutMissNav =
  "flex gap-1.5 [&_button]:inline-flex [&_button]:size-7 [&_button]:cursor-pointer [&_button]:items-center [&_button]:justify-center [&_button]:rounded-full [&_button]:border [&_button]:border-[var(--line,#d9ccb4)] [&_button]:bg-white [&_button]:p-0 [&_button]:text-[var(--ink,#241f1b)]! [&_button]:[font:inherit]! [&_button]:hover:border-copper [&_button]:hover:text-copper! [&_svg]:size-3.5";

/** The 2px at the sides keeps a card's edge from being cut; pulled out so cards line up with the title. */
export const checkoutMissList =
  "-mx-0.5 flex touch-pan-x scroll-px-0.5 snap-x snap-mandatory gap-2.5 overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-smooth px-0.5 pt-0.5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

/** Full card chrome when the row sits in the “don’t miss this” scroller. */
/** The picture tile is sized to its 36px column: the shared add-on tile is 44px and ran under the name. */
export const checkoutMissCard =
  `grid w-[min(72%,250px)] shrink-0 snap-start grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-2 ${photoCorner} bg-white px-2.5 py-2 max-[767px]:w-[min(78%,220px)] [&>:first-child]:size-9 [&_img]:size-9 [&_img]:rounded-lg [&_img]:bg-[var(--cream-2,#f3ebda)] [&_img]:object-contain [&_[data-addon-ph]]:size-9 [&_[data-addon-ph]]:rounded-lg [&_[data-addon-ph]]:bg-[var(--cream-2,#f3ebda)] [&_p:first-child]:line-clamp-2 [&_p:last-child]:mt-px [&_p:last-child]:text-caption [&_p:last-child]:leading-[1.2]`;

export const checkoutBadges =
  "m-0 text-center text-caption font-normal tracking-[0.03em] text-[var(--ink-2,#5b5148)] uppercase";

const stateCopy =
  "text-center [&_p]:m-0 [&_p]:mb-5 [&_p]:text-label [&_p]:leading-[1.6] [&_p]:text-[var(--ink-2,#5b5148)]";

export const checkoutDone =
  `${stateCopy} mx-auto max-w-[720px] px-4 pt-10 pb-12`;

export const checkoutEmpty =
  // In the middle of the space under the header, not stuck to its top (owner, 2026-12-29).
  `${stateCopy} mx-auto flex min-h-[55vh] max-w-[640px] flex-col items-center justify-center px-4 py-12`;

export const checkoutDoneActions = "flex flex-col items-center gap-3.5";

export const checkoutLoading =
  "flex min-h-[60vh] flex-col items-center justify-center";

export const checkoutError =
  "m-0 border border-[#e3b5a8] bg-[#fbefeb] px-3.5 py-3 text-start text-label leading-[1.5] text-[#8c3a2b]";

export const checkoutNote =
  "m-0 text-label leading-[1.55] text-[var(--ink-2,#5b5148)]";

export const checkoutSummaryNote = "mb-3.5";

export const checkoutLink =
  "cursor-pointer border-0 bg-transparent p-0 text-label! text-[var(--ink-2,#5b5148)]! underline! underline-offset-[3px] [font:inherit]! hover:text-copper!";

export const ocHero =
  "mx-auto flex max-w-[820px] flex-col items-center px-0 pt-6 pb-8 text-center";

export const ocHeroIntro =
  "mb-5 max-w-[500px] text-caption leading-[1.6] text-[var(--ink-2,#5b5148)] [&_strong]:font-medium [&_strong]:text-[var(--ink,#241f1b)] [&_strong]:wrap-anywhere";

export const ocBadge =
  "mb-3 grid size-14 place-items-center rounded-full bg-white shadow-[0_14px_34px_-18px_rgba(140,68,53,0.55)] [&_svg]:size-10 [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] [&_svg]:[stroke-width:2]";

export const ocBadgeSuccess = "text-[#2f7d4a]";
export const ocBadgeFailed = "text-[#b4483f]";
export const ocBadgePending = "text-copper";

export const ocBadgeRing = "stroke-current opacity-25";

// The mark rests drawn; the animation draws it in from hidden (keyframes from 48, fill backwards
// through the delay). Where animations never run (a background tab, reduced motion, a screenshot),
// the circle is never empty (UAE-G1235: it rested at offset 48 and only the animation showed it).
export const ocBadgeMark =
  "stroke-current [stroke-dasharray:48] animate-oc-draw motion-reduce:animate-none";

export const ocMeta =
  "mb-5 grid w-full grid-cols-[minmax(max-content,1.35fr)_repeat(3,minmax(0,1fr))] min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:grid-cols-2 min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:[&>div:nth-child(3)]:border-s-0 min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:[&>div:nth-child(n+3)]:border-t min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:[&>div:nth-child(n+3)]:border-[var(--line,#d9ccb4)] rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] text-start max-[640px]:grid-cols-1 [&_dt]:m-0 [&_dt]:mb-0.5 [&_dt]:text-caption [&_dt]:font-normal [&_dt]:text-[var(--ink-2,#5b5148)] [&_dd]:m-0 [&_dd]:text-label [&_dd]:font-medium [&_dd]:break-words [&_dd[dir=ltr]]:whitespace-nowrap [&_dd]:text-[var(--ink,#241f1b)] [&>div]:min-w-0 [&>div]:border-s [&>div]:border-[var(--line,#d9ccb4)] [&>div]:px-4 [&>div]:py-3 [&>div:first-child]:border-s-0 max-[640px]:[&_dt]:mb-0 max-[640px]:[&_dd]:text-end max-[640px]:[&>div]:flex max-[640px]:[&>div]:min-w-0 max-[640px]:[&>div]:flex-wrap max-[640px]:[&>div]:items-center max-[640px]:[&>div]:justify-between max-[640px]:[&>div]:gap-x-3 max-[640px]:[&>div]:gap-y-1.5 max-[640px]:[&>div]:border-s-0 max-[640px]:[&>div]:border-t max-[640px]:[&>div]:px-4 max-[640px]:[&>div]:py-3 max-[640px]:[&>div:first-child]:border-t-0";

/**
 * The subscription success summary (plan, monthly total, first order, next payment): the same
 * card as ocMeta, with the first-order column as wide as its order number (an identifier is never
 * broken across lines, U75) and the plan name allowed to wrap instead.
 */
export const ocMetaSubscription = ocMeta.replace(
  "grid-cols-[minmax(max-content,1.35fr)_repeat(3,minmax(0,1fr))]",
  "grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(max-content,1.2fr)_minmax(0,1.1fr)]",
);

/** A value over a second line (an order number over its status): stacked, the number kept whole. */
export const ocMetaStacked = "flex flex-col items-start gap-1 [&_bdi]:whitespace-nowrap";

export const ocMetaNumber = "flex items-center gap-2 [&_span]:tracking-[0.02em] [&_span]:whitespace-nowrap";

export const ocCopy =
  "cursor-pointer rounded-full border border-[var(--line,#d9ccb4)] bg-transparent px-2 py-0.5 text-caption! text-[var(--ink-2,#5b5148)]! [font:inherit]! hover:border-copper hover:text-copper!";

// A column is at least 200px only when the row is that wide (min(100%,…)): on a phone the
// buttons stack instead of pushing the page wider than the screen (U75).
export const ocActions =
  "grid w-full max-w-[460px] grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-2.5 [&>*]:min-h-11!";

/**
 * The success page grid (owner, 2027-01-01). Under 1024px one column in reading order: thank-you,
 * offer, progress and items, summary and delivery. From 1024px two columns that line up: with an
 * offer open, the two column boxes are real (left: thank-you, progress, items; right: offer, summary,
 * delivery), so neither leaves a hole; without one they dissolve and the thank-you spans both columns.
 */
export const ocPage =
  "group/oc mx-auto flex max-w-[1040px] flex-col gap-5 px-0 pb-20 min-[1024px]:grid min-[1024px]:grid-cols-[minmax(0,1.45fr)_minmax(320px,1fr)] min-[1024px]:items-start min-[1024px]:gap-x-6 min-[1024px]:gap-y-5";

export const ocMainCol =
  "contents min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:flex min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:min-w-0 min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:flex-col min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:gap-5";

export const ocSideCol =
  "contents min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:flex min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:min-w-0 min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:flex-col min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:gap-5";

/** The thank-you: first; over both columns when there is no offer beside it. */
export const ocHeroSlot = "order-1 min-[1024px]:col-span-2 min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:pt-2 min-[1024px]:group-has-[[data-testid=order-add-on]]/oc:pb-2";

export const ocOfferSlot = "order-2 min-w-0 empty:hidden";

export const ocLeftSlot = "order-3 min-w-0 min-[1024px]:col-start-1";

export const ocRightSlot = "order-4 min-w-0 min-[1024px]:col-start-2";

export const ocStack = "grid gap-5";

export const ocCard =
  // The account's block (20px inside) and its section title (16px medium), over one hairline.
  "rounded-[8px] bg-white p-5 shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] [&_h2]:m-0 [&_h2]:mb-4 [&_h2]:border-b [&_h2]:border-[var(--line)] [&_h2]:pb-3 [&_h2]:font-sans [&_h2]:text-body-lg [&_h2]:leading-snug [&_h2]:font-medium [&_h2]:text-[var(--ink)]";

/** The thank-you page offer: the same borderless card, without the section-heading rule (its own title and the product cards keep theirs). */
export const ocOfferCard = `min-w-0 rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] ${surfaceCardPad}`;

export const ocCardCount = "font-normal text-[var(--ink-2,#5b5148)]";

export const ocSteps =
  "m-0 grid list-none grid-cols-5 p-0 max-[640px]:grid-cols-1 max-[640px]:gap-3.5";

export const ocStep =
  "group/step relative flex flex-col items-center gap-1 px-1 text-center before:absolute before:top-2 before:inset-e-1/2 before:h-0.5 before:w-full before:bg-[var(--line,#d9ccb4)] before:content-[''] first:before:hidden data-[status=current]:before:bg-copper data-[status=done]:before:bg-copper max-[640px]:grid max-[640px]:grid-cols-[18px_1fr] max-[640px]:items-center max-[640px]:gap-x-3 max-[640px]:text-start max-[640px]:before:top-auto max-[640px]:before:bottom-1/2 max-[640px]:before:inset-s-3 max-[640px]:before:h-[calc(100%+14px)] max-[640px]:before:w-0.5";

export const ocStepDot =
  "relative z-[1] mb-1.5 size-[18px] rounded-full border-2 border-[var(--line,#d9ccb4)] bg-white group-data-[status=current]/step:border-copper group-data-[status=current]/step:shadow-[0_0_0_4px_rgba(140,68,53,0.14)] group-data-[status=current]/step:after:absolute group-data-[status=current]/step:after:inset-[3px] group-data-[status=current]/step:after:rounded-full group-data-[status=current]/step:after:bg-copper group-data-[status=current]/step:after:content-[''] group-data-[status=done]/step:border-copper group-data-[status=done]/step:bg-copper group-data-[status=done]/step:bg-[length:12px] group-data-[status=done]/step:bg-center group-data-[status=done]/step:bg-no-repeat group-data-[status=done]/step:bg-[url('data:image/svg+xml,%3Csvg_xmlns=%27http://www.w3.org/2000/svg%27_viewBox=%270_0_16_16%27_fill=%27none%27_stroke=%27white%27_stroke-width=%272.4%27_stroke-linecap=%27round%27_stroke-linejoin=%27round%27%3E%3Cpath_d=%27M4_8.5l2.5_2.5L12_5.5%27/%3E%3C/svg%3E')] max-[640px]:row-span-2 max-[640px]:m-0";

export const ocStepLabel =
  "text-caption font-medium text-[var(--ink,#241f1b)] group-data-[status=upcoming]/step:text-[var(--ink-2,#5b5148)]";

export const ocStepHint =
  "text-caption leading-[1.4] text-[var(--ink-2,#5b5148)] max-[640px]:col-start-2";

export const ocLines = "m-0 list-none p-0";

export const ocLine =
  "grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3.5 border-t border-[#efe5d6] py-3.5 first:border-t-0 first:pt-0 last:pb-0";

export const ocLineMedia =
  `${productThumb} size-14 font-[family-name:var(--font-display)] text-title-sm`;

export const ocLineBody = "flex min-w-0 flex-col gap-[3px]";

export const ocLineName = "text-label font-medium text-[var(--ink,#241f1b)]";

export const ocLineSub = "text-caption text-[var(--ink-2,#5b5148)]";

export const ocLineDiscount = "text-caption text-[var(--ink-2,#5b5148)]";

export const ocLinePrice = "text-label font-medium whitespace-nowrap text-copper";

export const ocAddress =
  "oc-address [:is(.oc-address)+&]:mt-4 [&_address]:text-label [&_address]:leading-[1.6] [&_address]:text-[var(--ink,#241f1b)] [&_address]:not-italic [&_address_span]:block [&_h3]:m-0 [&_h3]:mb-1 [&_h3]:text-caption [&_h3]:font-medium [&_h3]:text-[var(--ink-2,#5b5148)]";

export const ocAddressName = "font-medium";

export const ocAddressSame = "m-0 text-label text-[var(--ink-2,#5b5148)]";

export const ocMethods =
  "mt-[18px] grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[var(--line,#d9ccb4)] pt-4 [&_dt]:m-0 [&_dt]:mb-1 [&_dt]:text-caption [&_dt]:font-medium [&_dt]:text-[var(--ink-2,#5b5148)] [&_dd]:m-0 [&_dd]:text-label [&_dd]:break-words [&_dd]:text-[var(--ink,#241f1b)] [&>div]:min-w-0";

export const stripePayBrands =
  "ms-auto text-caption tracking-[0.06em] text-[var(--ink-2,#5b5148)] uppercase";

export const stripePayElementLoading =
  "pointer-events-none absolute h-px w-px overflow-hidden opacity-0";

export const stripePayState =
  "flex min-h-[260px] flex-col items-center justify-center gap-3.5 px-0 py-6 text-center";

export const stripePaySummaryState = "min-h-[180px]";

export const stripePayStateTitle =
  "mt-1 mb-0 font-[family-name:var(--font-display)] text-body text-[var(--ink,#241f1b)]";

export const stripePayTrust =
  "m-0 flex items-center justify-center gap-2 text-center text-caption leading-[1.5] text-[var(--ink-2,#5b5148)] [&_svg]:shrink-0 [&_svg]:text-[#2f7d4a]";

export const stripePayOrderNo =
  "mt-1 mb-0 text-caption tracking-[0.04em] text-[var(--ink-2)] uppercase [&_span]:font-medium [&_span]:text-[var(--ink,#241f1b)]";
