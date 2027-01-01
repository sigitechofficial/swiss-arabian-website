import { productThumb } from "./productCard";
import { tapArea } from "@/styles/tapArea";

/**
 * Tailwind stand-ins for the signed-in account area. Same language as the bag
 * and checkout: cream page, white hairline cards, copper accents, small caps
 * panel titles.
 */

export const accountTabs = "border-b border-[var(--line)] bg-[var(--cream,#faf6ee)]";

/**
 * Laptops: every tab in view, wrapping to a second line only if ever needed (never scrolled, so the
 * first tab is never cut). Below 1200px the row scrolls without a scrollbar and fades on the side
 * where more tabs wait. The padding leaves room for the focus ring.
 */
export const accountTabsList =
  "flex items-center gap-0.5 py-1.5 min-[1200px]:flex-wrap max-[1199px]:overflow-x-auto max-[1199px]:scroll-px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden data-[more-after]:[mask-image:linear-gradient(to_right,black_82%,transparent)] rtl:data-[more-after]:[mask-image:linear-gradient(to_left,black_82%,transparent)] data-[more-before]:[mask-image:linear-gradient(to_left,black_82%,transparent)] rtl:data-[more-before]:[mask-image:linear-gradient(to_right,black_82%,transparent)] data-[more-before]:data-[more-after]:[mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]";

/** A pill per section, icon first. The current one is filled copper, like the primary buttons. */
export const accountTab =
  "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-[11px] text-caption whitespace-nowrap text-[var(--ink-2,#5b5148)] no-underline transition-colors duration-200 hover:bg-[rgb(140_68_53/0.08)] hover:text-[var(--ink,#241f1b)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--copper,#8c4435)] aria-[current=page]:bg-[var(--copper,#8c4435)] aria-[current=page]:px-3.5 aria-[current=page]:font-medium aria-[current=page]:text-white aria-[current=page]:shadow-[0_4px_12px_rgba(140,68,53,0.22)] [&_svg]:shrink-0 [&_svg]:text-[var(--copper,#8c4435)] aria-[current=page]:[&_svg]:text-white";

/** Sign out: the row's last item, quiet (a tab without a fill), pushed to the end on laptops. */
export const accountTabSignOut =
  "inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-transparent px-[11px] text-caption whitespace-nowrap text-[var(--ink-2)] transition-colors duration-200 [font:inherit] hover:bg-[rgb(140_68_53/0.08)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--copper)] min-[1200px]:ms-auto [&_svg]:shrink-0";

export { crumbs as accountCrumbs } from "./shopChrome";

/**
 * Every account page's title (owner, 2027-01-01: one style, modest, never bold): 24px on laptops,
 * 20px on phones, regular weight. Dashboard, orders, profile and every other account page use it;
 * change it here for all of them.
 */
export const accountPageHeading =
  "m-0 font-[family-name:var(--font-display)] text-title-lg leading-[1.15] font-normal tracking-[-0.01em] capitalize max-[599px]:text-title";

/**
 * A section's title inside an account page or block ("Active orders", "Your account", an empty
 * state's line): one style, 16px medium, everywhere (owner, 2027-01-01).
 */
export const accountSectionTitle = "m-0 font-sans text-body-lg leading-snug font-medium text-[var(--ink)]";

/**
 * Text on account pages: two sizes, one role each. Body (what the shopper reads: names, values,
 * sentences) is 14px; secondary (labels, dates, hints under a value) is 13px muted. Both regular.
 */
export const accountText = "text-body-sm leading-normal font-normal text-[var(--ink)]";
export const accountTextMuted = "text-label leading-normal font-normal text-[var(--ink-2)]";

/**
 * The account's buttons, three kinds and no more (owner, 2027-01-01): a filled copper primary, an
 * outlined secondary, both 40px pills at 14px medium, and a 32px chip for filters (filled ink when
 * on). The outline is darker than the pale hairline so a button always reads as a button.
 */
const buttonBase =
  "inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-body-sm font-medium whitespace-nowrap no-underline transition-colors duration-[var(--dur,0.2s)] ease-[var(--ease,ease)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--copper)] disabled:cursor-not-allowed disabled:opacity-50 [&>svg]:shrink-0";
export const accountButton = `${buttonBase} border-0 bg-[var(--copper)] text-white hover:bg-[var(--copper-deep)]`;
export const accountButtonOutline = `${buttonBase} border border-[rgb(33_33_33/0.22)] bg-white text-[var(--ink)] hover:border-[var(--copper)] hover:text-[var(--copper)]`;
export const accountChip =
  "inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[rgb(33_33_33/0.22)] bg-white px-3.5 text-label font-medium whitespace-nowrap text-[var(--ink-2)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)] aria-pressed:border-[var(--ink)] aria-pressed:bg-[var(--ink)] aria-pressed:text-white aria-selected:border-[var(--ink)] aria-selected:bg-[var(--ink)] aria-selected:text-white";

export const accountHead = "flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-1 pb-5 min-[768px]:pt-2";

export const accountEyebrow =
  "m-0 mb-2.5 text-caption font-semibold text-[var(--copper,#8c4435)]";

export const accountLede = "m-0 mt-3 max-w-measure-54 text-label leading-[1.6] text-[var(--ink-2,#5b5148)]";

export const accountLayout =
  "grid grid-cols-[minmax(0,1fr)_minmax(280px,340px)] items-start gap-5 pb-[clamp(2rem,4vw,3rem)] max-[900px]:grid-cols-1";

export const accountCol = "flex min-w-0 flex-col gap-5";

export const accountPanel =
  "min-w-0 overflow-hidden rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)]";

/**
 * A white content block on an account page (owner, 2027-01-01: white blocks as on checkout, no
 * borders, the same on every account page). The padded form of accountPanel.
 */
export const accountBlock =
  "min-w-0 rounded-[8px] bg-white p-5 shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)]";

/** The one inner padding of every white block and panel row (20px, phones too). */
export const accountInset = "p-5";

/** Rows inside a block keep their hairlines between them, not under the last one. */
export const accountBlockRows = "[&>*:last-child]:border-b-0 [&>*:last-child]:pb-0";

export const accountPanelHead =
  "flex items-center justify-between gap-4 border-b border-[var(--line)] px-5 py-4";

export const accountPanelTitle = accountSectionTitle;

export const accountPanelLink = `${tapArea} ` +
  "inline-flex shrink-0 items-center gap-1 text-label font-medium text-[var(--copper,#8c4435)] no-underline hover:underline";

export const accountPanelBody = "p-5";

/** Recent order: one quiet row instead of a card inside the card. */
export const accountOrder = "flex flex-wrap items-center gap-x-4 gap-y-3 p-5";

export const accountOrderMark =
  "grid size-10 shrink-0 place-items-center rounded-full bg-[rgb(140_68_53/0.08)] text-[var(--copper)]";

export const accountOrderHeadline = "m-0 text-body-sm leading-snug font-medium text-[var(--ink,#241f1b)]";

export const accountOrderMeta =
  "m-0 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-[var(--ink-2,#5b5148)] [&_b]:font-semibold [&_b]:text-[var(--ink,#241f1b)] [&_i]:text-[var(--line,#d9ccb4)] [&_i]:not-italic";

export const accountOrderCta = accountButtonOutline;

export const accountEmpty = "flex flex-col items-center px-6 py-9 text-center";

/**
 * Shortcuts share one panel, two per row (one on phones), icon beside the text, split by the same 1px
 * hairline as every list row (each tile draws its end and bottom line; the grid's -1px margins tuck
 * the outer ones under the panel's edge).
 */
export const accountTiles =
  "-mb-px -me-px grid grid-cols-2 max-[640px]:grid-cols-1";

export const accountTile =
  "group/tile relative flex flex-row items-start gap-4 border-e border-b border-[var(--line)] bg-white min-[641px]:last:odd:col-span-2 py-5 ps-5 pe-11 text-start no-underline transition-colors duration-[var(--dur,0.2s)] ease-[var(--ease,ease)] hover:bg-[var(--cream,#faf6ee)]";

export const accountTileIcon =
  "grid size-10 shrink-0 place-items-center rounded-full bg-[rgb(140_68_53/0.08)] text-[var(--copper,#8c4435)]";

export const accountTileTitle = "m-0 text-body-sm font-medium text-[var(--ink,#241f1b)]";

export const accountTileCopy = "m-0 mt-1 text-label leading-normal text-[var(--ink-2,#5b5148)]";

export const accountTileArrow =
  "absolute end-4 top-1/2 -translate-y-1/2 text-[rgb(33_33_33/0.3)] transition-[color,translate] duration-[var(--dur,0.2s)] ease-[var(--ease,ease)] group-hover/tile:translate-x-0.5 group-hover/tile:text-[var(--copper,#8c4435)] rtl:rotate-180 rtl:group-hover/tile:-translate-x-0.5";

export const accountAddressName = "m-0 text-body-sm font-medium text-[var(--ink,#241f1b)]";

export const accountAddressLines = "m-0 mt-1.5 text-label leading-normal text-[var(--ink-2,#5b5148)]";

export const accountHelpList = "m-0 list-none p-0 [&_li+li]:border-t [&_li+li]:border-[var(--line)]";

export const accountHelpLink =
  "group/help flex items-center gap-3 px-5 py-3.5 text-body-sm font-normal text-[var(--ink,#241f1b)] no-underline transition-colors duration-[var(--dur,0.2s)] ease-[var(--ease,ease)] hover:bg-[var(--cream,#faf6ee)] [&>svg:first-child]:shrink-0 [&>svg:first-child]:text-[var(--copper,#8c4435)] [&>svg:last-child]:ms-auto [&>svg:last-child]:shrink-0 [&>svg:last-child]:text-[rgb(33_33_33/0.3)] rtl:[&>svg:last-child]:rotate-180";

/* ── Order detail and tracking ─────────────────────────────────────────────── */

export const accountPrimaryCta = accountButton;

export const orderHeadMeta = "m-0 mt-3 flex flex-wrap items-center gap-x-3 gap-y-2";

/** A short notice above the panels: cancelled, needs help, could not cancel. */
export const orderNotice =
  "m-0 rounded-[var(--radius-lg,4px)] border px-5 py-3.5 text-label leading-[1.55]";

export const orderNoticeTone = {
  success: "border-[#b7dfc4] bg-[#eef8f1] text-[#1a7338]",
  info: "border-[var(--line)] bg-white text-[var(--ink,#241f1b)]",
  error: "border-[#e3b5a8] bg-[#fbefeb] text-[#8c3a2b]",
} as const;

export const orderCancel =
  "flex flex-wrap items-center justify-between gap-4 rounded-[8px] bg-[#f7efdd] px-5 py-4 text-[#6d5320]";

export const orderCancelBtn =
  "inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-[#c9a45c] bg-white px-5 text-caption font-medium text-[#6d5320] transition-colors [font:inherit] hover:bg-[#fbf5e8] disabled:opacity-60";

export const orderCancelConfirm =
  "inline-flex h-10 cursor-pointer items-center justify-center rounded-full border-0 bg-[#8c3a2b] px-5 text-caption font-medium text-white transition-opacity [font:inherit] disabled:opacity-60";

/**
 * Progress: five numbered stops joined by a hairline that fills in copper. Phones have about 67px
 * per stop, less than "Confirmed" or "Out for delivery" (UAE-G926: "ConfirmedPreparing"), so there
 * only the current stop's name shows, centred under the row; the others stay for screen readers.
 */
export const orderSteps = "relative m-0 flex list-none items-start p-0 px-6 pt-6 pb-5 max-[599px]:px-3 max-[599px]:pb-11";

export const orderStep = "flex min-w-0 flex-1 flex-col items-center gap-2.5 text-center";

export const orderStepRail = "flex w-full items-center";

export const orderStepLine = "h-px flex-1 bg-[var(--line)] data-[on=true]:bg-[var(--copper,#8c4435)] data-[edge=true]:opacity-0";

export const orderStepDot =
  "grid size-8 shrink-0 place-items-center rounded-full border border-[var(--line)] bg-white text-caption font-semibold text-[rgb(33_33_33/0.45)] data-[state=done]:border-[var(--copper,#8c4435)] data-[state=done]:text-[var(--copper,#8c4435)] data-[state=current]:border-[var(--copper,#8c4435)] data-[state=current]:bg-[var(--copper,#8c4435)] data-[state=current]:text-white";

export const orderStepLabel =
  "max-[599px]:not-data-[state=current]:sr-only max-[599px]:data-[state=current]:absolute max-[599px]:data-[state=current]:inset-x-3 max-[599px]:data-[state=current]:bottom-4 max-[599px]:data-[state=current]:text-center text-caption leading-tight text-[rgb(33_33_33/0.5)] data-[state=done]:text-[var(--ink,#241f1b)] data-[state=current]:font-semibold data-[state=current]:text-[var(--copper,#8c4435)]";

/** Two facts under the stepper, split by a hairline. */
export const orderFacts =
  "grid grid-cols-2 gap-px border-t border-[var(--line)] bg-[var(--line)] max-[599px]:grid-cols-1";

export const orderFact = "bg-white px-6 py-4 max-[599px]:px-5";

/** Secondary ink, not 50% black: that grey on white is under the 4.5:1 small-text contrast. */
export const orderFactLabel =
  "m-0 text-caption text-[var(--ink-2)]";

export const orderFactValue = "m-0 mt-1.5 text-body-sm font-semibold text-[var(--ink,#241f1b)]";

export const orderFactNote = "m-0 mt-1.5 text-caption leading-[1.55] text-[var(--ink-2,#5b5148)]";

export const orderLines = "m-0 list-none p-0 [&_li+li]:border-t [&_li+li]:border-[var(--line)]";

export const orderLine = "flex items-center gap-4 px-6 py-4 max-[599px]:px-5";

export { productThumb };

export const orderLineThumb = `${productThumb} size-14`;

export const orderLineName = "m-0 text-body-sm leading-snug font-semibold text-[var(--ink,#241f1b)]";

export const orderLineMeta = "m-0 mt-1 text-caption leading-[1.5] text-[var(--ink-2,#5b5148)]";

export const orderLinePrice = "m-0 shrink-0 text-body-sm font-semibold whitespace-nowrap text-[var(--ink,#241f1b)]";

export const orderTotals =
  "m-0 flex flex-col gap-2.5 text-label [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&_dt]:text-[var(--ink-2,#5b5148)] [&_dd]:m-0 [&_dd]:font-medium [&_dd]:text-[var(--ink,#241f1b)]";

export const orderTotalRow =
  "mt-1 border-t border-[var(--line)] pt-3.5 text-body [&_dt]:font-semibold! [&_dt]:text-[var(--ink,#241f1b)]! [&_dd]:font-semibold!";

export const orderSave = "text-[var(--copper,#8c4435)]!";

export const orderDetailBlock = "[&+&]:mt-4 [&+&]:border-t [&+&]:border-[var(--line)] [&+&]:pt-4";

export const orderDetailText =
  "m-0 mt-1.5 text-label leading-[1.6] text-[var(--ink-2,#5b5148)] not-italic [&_b]:block [&_b]:font-semibold [&_b]:text-[var(--ink,#241f1b)]";

export const orderShipment = "px-6 py-5 max-[599px]:px-5 [&+&]:border-t [&+&]:border-[var(--line)]";

export const orderShipmentCta = accountButtonOutline;

/** Events: a dot per entry on a hairline; the newest dot is copper. */
export const orderEvents = "m-0 flex list-none flex-col p-0";

export const orderEvent = "flex gap-4 pb-4 last:pb-0";

export const orderEventRail = "flex w-2 shrink-0 flex-col items-center";

export const orderEventDot =
  "mt-1.5 size-2 shrink-0 rounded-full bg-[var(--line)] data-[latest=true]:bg-[var(--copper,#8c4435)]";

export const orderEventLine = "mt-1 w-px flex-1 bg-[var(--line)]";

export const orderEventTitle = "m-0 text-label font-semibold text-[var(--ink,#241f1b)] [&_span]:font-normal [&_span]:text-[var(--ink-2,#5b5148)]";

export const orderEventTime = "m-0 mt-0.5 text-caption text-[rgb(33_33_33/0.5)]";
