import { tileGround, photoCorner } from "./productCard";
import { contentModalFooterButton, stateTitleSize, surfaceCard, surfaceCardPad } from "./shopChrome";

/** Tailwind stand-ins for the bag drawer, bag page, and shared summary chrome. */

export const drawerPanel =
  "relative flex h-full w-full flex-col overflow-hidden rounded-[18px_0_0_18px] bg-[var(--cream,#faf6ee)] text-[var(--ink,#1a1512)] [transform:translateZ(0)] [will-change:transform] max-[599px]:rounded-none [body[data-gift-reveal]_&]:animate-cart-whoop-flash motion-reduce:[body[data-gift-reveal]_&]:animate-none";

export const drawerPanelFlash = "animate-cart-whoop-flash motion-reduce:animate-none";

export const confettiLayer =
  "pointer-events-none absolute inset-0 z-40 overflow-visible motion-reduce:hidden!";

export const confettiPiece =
  "absolute top-[var(--y)] left-[var(--x)] h-[var(--h)] w-[var(--w)] bg-[var(--c)] opacity-0 [animation-delay:var(--d)] [will-change:transform,opacity] animate-cart-confetti";

/** Party popper icon that bursts open when a bundle completes; --flip mirrors the right one. */
export const partyPopper =
  "absolute top-[var(--y)] left-[var(--x)] grid size-10 place-items-center rounded-full bg-white text-[var(--copper,#8c4435)] opacity-0 shadow-[0_6px_18px_rgba(140,68,53,0.28)] animate-cart-popper";

export const confettiCircle = "rounded-full";
export const confettiRibbon = "rounded-[1px]";
export const confettiDiamond = "[clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]";

export const drawerHead =
  "flex items-center justify-between gap-3 border-b border-[rgb(33_33_33/0.08)] px-4 py-3 [&_h2]:m-0 [&_h2]:font-[family-name:var(--font-display)] [&_h2]:text-title-sm [&_h2]:font-semibold [&_h2]:tracking-[0.01em] [&_h2]:text-[var(--ink,#1a1512)]";

/** Pulled out so the cross itself, not its tap area, ends on the panel's 16px gutter. */
export const drawerClose =
  "-me-4 grid size-11 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-inherit transition-colors duration-[var(--dur,0.2s)] ease-[var(--ease,ease)] hover:bg-[rgb(33_33_33/0.06)]";

/** Bundle / promotion progress, pinned between the header and the scrolling lines. */
export const drawerRail = "relative z-[1] shrink-0 pb-2 empty:hidden";

export const drawerBody =
  "min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-0 pt-0 pb-4 [scrollbar-color:rgb(26_21_18/0.22)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[rgb(26_21_18/0.22)] [&::-webkit-scrollbar-track]:bg-transparent hover:[&::-webkit-scrollbar-thumb]:bg-[rgb(26_21_18/0.36)]";

export const drawerItems = "flex flex-col";

/** Direct-child empty copy and the shop link. Nested recommendation links stay plain. */
/** Empty bag: a short centred message + CTA, then left-aligned recovery rails. */
export const drawerEmpty = "flex flex-col pb-2";

export const drawerEmptyHero =
  "mx-4 mt-2 mb-1 flex flex-col items-center border-b border-[rgb(33_33_33/0.08)] pt-6 pb-7 text-center";

export const drawerEmptyIcon =
  "mb-3 grid size-14 place-items-center rounded-full bg-[rgb(140_68_53/0.08)] text-[var(--copper,#8c4435)]";

/** "Your bag is empty": the same 20px regular as every other empty message (owner 2026-12-31). */
export const drawerEmptyTitle =
  `m-0 font-[family-name:var(--font-display)] ${stateTitleSize} font-normal text-[var(--ink,#1a1512)]`;

export const drawerEmptyCopy = "mt-1.5 mb-5 max-w-measure-30 text-label leading-snug text-[rgb(33_33_33/0.6)]";

export const drawerEmptyCta =
  "inline-flex h-11 items-center justify-center rounded-full bg-[var(--copper,#8c4435)] px-7 text-label font-medium text-white no-underline transition-colors duration-[var(--dur,0.2s)] hover:bg-[var(--copper-deep,#6d3428)]";

/**
 * Drawer rails: one card with the next peeking in, until lg (drawer 520px)
 * fits exactly two across the swiper's content box. The rest swipe in.
 */
export const emptyBagCardFit = "w-[78%]! lg:w-[calc(50%-5px)]!";

export const drawerLine =
  "grid min-w-0 grid-cols-[76px_minmax(0,1fr)] items-start gap-3.5 overflow-hidden border-b border-[rgb(33_33_33/0.06)] px-4 py-4";

export const drawerLineImg =
  `${tileGround} ` +
  `grid size-[76px] place-items-center overflow-hidden ${photoCorner} bg-white [&_img]:block [&_img]:size-full [&_img]:object-contain`;

/**
 * Two columns so the first bundle tag and the quantity stepper share a width:
 * tags and actions flatten into the grid (display: contents). The 6.25rem floor
 * matches the "Part of bundle" tag, so lines without a tag get the same stepper.
 * The stepper always starts its own row, so a lone tag (a set still missing a
 * slot has no "25% off" segment) does not pull it up beside the tag.
 */
export const drawerLineBody = "grid min-w-0 grid-cols-[minmax(6.25rem,max-content)_minmax(0,1fr)] items-center gap-1.5";

/**
 * Name and price. On phones the price goes under the name and the name has three lines, so an
 * edition number at the end is not cut off (UAE-G869: "THE COLLECTOR'S EDITION…").
 */
/**
 * Name on the left, price on the right on every screen (the owner: "why the hell you move prices
 * under?"): f12cdcc9 stacked the price under the name below 480px. The name wraps to 3 lines instead.
 */
export const drawerLineTop = "col-span-2 flex min-w-0 items-start justify-between gap-3";

export const drawerLineName =
  "m-0 min-w-0 text-label leading-[1.35] font-medium break-words text-[var(--ink,#1a1512)] line-clamp-2 max-[480px]:line-clamp-3";

/**
 * A line's name with its size right under it, the price beside them both: the size follows the name,
 * however many lines the price (old and new on sale) or the name takes (owner, 2026-12-25). Bag
 * drawer, bag page, chat bag and checkout.
 */
export const lineNameBlock = "flex min-w-0 flex-col gap-1.5";

export const drawerLineMeta =
  "m-0 text-caption leading-snug text-[var(--ink-2)]";

export const drawerLineNote = "contents";

/** A small light tag on a line ("Free gift"). */
export const drawerLineTag =
  "inline-flex items-center justify-center justify-self-stretch rounded-full bg-[rgb(140_68_53/0.1)] px-2 py-0.5 text-caption leading-[1.4] font-semibold tracking-[0.02em] text-[var(--copper,#8c4435)]";

export const drawerLineActions = "contents";

/**
 * A bag line's quantity control (bag drawer, bag page, chat bag): a 36px pill around the same minus,
 * number and plus (owner, 2026-12-25: the 46px pill looked bulky). Each button's press area reaches
 * past the pill to 44px, so the pill must not clip.
 */
export const lineQty =
  "col-start-1 mt-1 inline-flex items-center justify-between justify-self-stretch rounded-full border border-[rgb(33_33_33/0.14)] [&_button]:relative [&_button]:inline-flex [&_button]:h-[34px] [&_button]:w-8 [&_button]:cursor-pointer [&_button]:items-center [&_button]:justify-center [&_button]:rounded-full [&_button]:border-0 [&_button]:bg-transparent [&_button]:p-0 [&_button]:text-[var(--ink)]! [&_button]:before:absolute [&_button]:before:-inset-x-1.5 [&_button]:before:-inset-y-[5px] [&_button]:before:content-[''] [&_button]:hover:bg-[var(--cream-2)] [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-35 [&_span]:min-w-6 [&_span]:flex-1 [&_span]:text-center [&_span]:text-label";

/** A bag line's bin button: its icon ends at the price's edge, its press area is 44px. */
export const lineRemove =
  "relative -me-[9px] mt-1 grid size-9 cursor-pointer place-items-center justify-self-end rounded-full border-0 bg-transparent p-0 text-[rgb(33_33_33/0.6)] before:absolute before:-inset-1 before:content-[''] hover:bg-[var(--cream-2)] hover:text-[var(--ink)]";

export const drawerLinePrice =
  "m-0 shrink-0 text-body-sm leading-none font-medium whitespace-nowrap text-[var(--copper,#8c4435)]";

export const cartRecs = "px-0 pt-4";

/** The bag's rails ("Recently viewed", "New arrivals"): 13px, medium at most (owner 2026-12-31; was 12px semibold). */
export const cartRecsTitle =
  "mx-4 mt-0 mb-3 text-label font-medium tracking-[0.04em] text-[var(--ink,#241f1b)] capitalize";

export const cartRecsSwiper =
  "flex gap-2.5 overflow-x-auto scroll-px-4 px-4 [scrollbar-width:none] snap-x snap-mandatory [&::-webkit-scrollbar]:hidden";

export const cartRec =
  `relative grid min-h-[108px] w-[min(78%,280px)] shrink-0 snap-start grid-cols-[92px_1fr] items-stretch gap-2.5 ${photoCorner} border border-[rgb(33_33_33/0.06)] bg-[var(--cream,#faf6ee)] p-2.5`;

/** The picture of a suggestion in the bag (cartRec): the product tile. */
export const cartRecMedia =
  `${tileGround} grid size-[92px] shrink-0 self-center place-items-center overflow-hidden ${photoCorner} bg-white [&_img]:size-full [&_img]:object-contain`;

/** Empty-bag suggestions. White so they read against the cream drawer. */
export const emptyBagCard =
  `relative grid h-[104px] w-[248px] shrink-0 snap-start grid-cols-[72px_minmax(0,1fr)] items-center gap-2.5 overflow-hidden ${photoCorner} border border-[rgb(28_25_23/0.1)] bg-white p-2.5 text-start shadow-[0_1px_2px_rgb(28_25_23/0.04)]`;

/** The picture of a suggestion on the empty bag (emptyBagCard): the product tile. */
export const emptyBagMedia =
  `${tileGround} grid size-[72px] shrink-0 self-center place-items-center overflow-hidden ${photoCorner} bg-[#f3ebe0] [&_img]:size-full [&_img]:object-contain`;

/** No-image stand-in sized to the card's 72px image column. */
export const emptyBagPh = `block size-[72px] self-center ${photoCorner} bg-[#f3ebe0]`;

export const emptyBagName =
  "m-0 line-clamp-2 text-label leading-[1.3] font-medium tracking-[0.04em] text-[var(--ink,#1a1512)] capitalize";

/** 32px to see, 44px to tap (the invisible ring, UAE-G837). */
export const emptyBagAdd =
  "absolute top-1/2 inset-e-2.5 grid size-8 -translate-y-1/2 after:absolute after:-inset-1.5 after:rounded-full after:content-[''] cursor-pointer place-items-center rounded-full border border-[var(--ink,#241f1b)] bg-white p-0 text-[var(--ink,#241f1b)]! hover:bg-[var(--ink,#241f1b)]! hover:text-white! disabled:cursor-wait disabled:opacity-50";

export const cartRecPh = "block size-[92px] self-center rounded-none bg-[#f3ebe0]";

export const cartRecCopy = "flex min-w-0 flex-col pe-[52px]";

export const cartRecName =
  "m-0 text-caption leading-[1.3] font-medium tracking-[0.04em] text-[var(--ink,#1a1512)] capitalize";

export const cartRecPrice = "mt-1 mb-0 text-caption font-normal text-[var(--ink,#1a1512)]";

export const cartRecSize =
  "mt-auto pt-2 text-caption tracking-[0.02em] text-[var(--ink-2)]";

/**
 * The round "+" that adds a suggested product, the same on every row of the bag and checkout (owner,
 * 2026-12-17: one was an outline, the other copper). 32px with a 44px touch area.
 */
export const roundAdd =
  "relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0! bg-copper! p-0! text-white! after:absolute after:-inset-1.5 after:rounded-full after:content-[''] hover:bg-copper-deep! disabled:cursor-not-allowed disabled:opacity-50 aria-busy:cursor-wait aria-busy:opacity-100 [&_svg]:size-4";

export const cartRecAdd = `${roundAdd} absolute! inset-e-3 bottom-3`;

export const drawerFoot =
  "shrink-0 border-t border-[rgb(33_33_33/0.08)] bg-[var(--cream,#faf6ee)] px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]";

export const drawerTotalRow =
  "mt-3.5 mb-1 flex items-baseline justify-between border-t border-[rgb(28_25_23/0.1)] pt-3.5 font-sans text-body text-[var(--ink,#1a1512)] [&_strong]:font-semibold [&_strong]:text-[var(--copper,#8c4435)]";

/**
 * "View bag" and "Checkout · total" on one row, a third and two thirds. When the words do not fit
 * (French on a small phone) they go to two rows with Checkout on top: nothing is cut.
 */
export const drawerActions = "mt-1 flex flex-wrap-reverse gap-2";

/**
 * The drawer's main button: "Checkout · total" (QA-65). While it is busy the ring stands on the
 * dot and takes no width of its own, so the row cannot jump to two rows and back.
 */
export const drawerCheckout =
  "flex h-12 min-w-max flex-[2_1_0%] gap-1.5 px-3 sm:gap-2 sm:px-4 cursor-pointer items-center justify-center whitespace-nowrap rounded-full border-0 bg-[var(--copper,#8c4435)] font-sans text-label sm:text-body-sm font-medium text-white no-underline transition-colors duration-[var(--dur,0.2s)] ease-[var(--ease,ease)] hover:bg-[var(--copper-deep,#6d3428)] aria-disabled:pointer-events-none aria-disabled:cursor-not-allowed aria-disabled:opacity-45 relative overflow-hidden aria-busy:opacity-100";

/** "View bag" beside it: outline only, so Checkout stays the main step. */
export const drawerViewLink =
  "flex h-12 min-w-max flex-[1_1_0%] items-center justify-center whitespace-nowrap rounded-full border border-[var(--copper)] px-3 sm:px-4 font-sans text-label sm:text-body-sm font-medium text-[var(--copper)] no-underline transition-colors duration-[var(--dur,0.2s)] ease-[var(--ease,ease)] hover:border-[var(--copper-deep)] hover:text-[var(--copper-deep)]";

export const drawerCheckoutDot = "relative";
export const drawerCheckoutRing = "absolute inset-0 flex items-center justify-center [&>*]:me-0 [&>*]:size-[0.85em]";

/** The total inside the Checkout button. */
export const drawerCheckoutAmount = "font-semibold";

/** The bag's cards stand close together: 8 px under the title and between the cards, 16 px between the columns. */
export const cartPageHead = "mt-2 mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1";

export const cartPageCount = "text-label text-[var(--ink-2,#5b5148)]";

export const cartLayout =
  "grid grid-cols-[minmax(0,1fr)_minmax(300px,360px)] items-start gap-x-4 gap-y-2 pb-[clamp(2.5rem,5vw,4rem)] max-[860px]:grid-cols-1 [body[data-gift-reveal]_&]:animate-cart-whoop-flash motion-reduce:[body[data-gift-reveal]_&]:animate-none";

/** min-w-0 so the sideways product rails scroll instead of widening the page. */
export const cartItemsCol = "relative flex min-w-0 flex-col gap-2 min-[861px]:col-start-1 min-[861px]:row-start-1";

/** The bag page's summary place: right column, beside the bag. */
export const cartSummaryPlace = "min-[861px]:col-start-2 min-[861px]:row-start-1";

/** Suggestions (Bestsellers, quick-add offers): under the bag on desktop, after the summary on phones (C52). */
export const cartExtrasCol =
  "flex min-w-0 flex-col gap-2 empty:hidden max-[860px]:order-last min-[861px]:col-start-1 min-[861px]:row-start-2";

/** Bag lines in one card — same row rhythm as the drawer and checkout summary. */
export const cartLinesCard =
  `overflow-hidden ${surfaceCard}`;

export const cartRow =
  `grid min-w-0 grid-cols-[88px_minmax(0,1fr)] items-start gap-4 border-b border-[rgb(33_33_33/0.06)] last:border-b-0 ${surfaceCardPad} max-[767px]:grid-cols-[72px_minmax(0,1fr)] max-[767px]:gap-3.5`;

export const cartRowMedia =
  `${tileGround} ` +
  `block aspect-square overflow-hidden ${photoCorner} bg-[var(--cream-2,#f3ebda)] [&_img]:block [&_img]:size-full [&_img]:object-contain`;

/**
 * Two columns so the "Part of bundle" tag and the quantity stepper share a width
 * (tags and actions flatten into the grid). The 6.25rem floor matches the tag,
 * so lines without one get the same stepper — same as the bag drawer.
 */
export const cartRowBody =
  "grid min-w-0 grid-cols-[minmax(6.25rem,max-content)_minmax(0,1fr)] items-center gap-x-1.5 gap-y-2";

export const cartRowTop = "col-span-2 flex min-w-0 items-start justify-between gap-4";

export const cartRowName =
  "m-0 min-w-0 text-label leading-[1.35] font-medium text-[var(--ink,#1a1512)] [&_a]:text-inherit [&_a]:no-underline";

export const cartRowPrice =
  "m-0 shrink-0 text-end text-body-sm leading-tight font-medium whitespace-nowrap text-[var(--copper,#8c4435)]";

export const cartRowMeta = "m-0 text-caption leading-snug text-[var(--ink-2)]";

export const cartRowTags = "contents";

export const cartRowActions = "contents";

/** "Only 6 available" under a line whose quantity has reached the stock in hand. */
export const cartQtyLimit =
  "col-span-2 m-0 text-caption leading-snug text-[var(--copper-deep,#6d3428)]";

export const cartMiss = "mb-[18px]";

export const cline =
  "grid grid-cols-[96px_1fr] gap-4 rounded-[8px] border border-[var(--line)] bg-white px-[1.1rem] py-[0.9rem] shadow-none max-[767px]:grid-cols-[88px_1fr] max-[767px]:gap-3.5 max-[767px]:px-[1.125rem] max-[767px]:py-4 [&_h3]:m-0 [&_h3]:font-[family-name:var(--font-display)] [&_h3]:text-caption [&_h3]:font-medium [&_h3]:tracking-[0.02em] [&_h3]:text-[var(--ink)] [&_h3]:uppercase [&_h3_a]:text-inherit [&_h3_a]:no-underline [&_h3_a]:hover:text-[var(--copper)]";

export const clineMedia =
  `block aspect-square overflow-hidden ${photoCorner} bg-[var(--cream-2,#f3ebda)] [&_img]:block [&_img]:size-full [&_img]:object-contain`;

export const clineBody = "flex min-w-0 flex-col justify-between py-1";

/** Name left, price right on every screen, as in the drawer (the owner, 2026-12-11). */
export const clineRow = "flex items-start justify-between gap-3";

export const clinePrice = "text-label font-medium whitespace-nowrap text-[var(--copper)]";

export const clineMeta =
  "mt-1.5 mb-3.5 text-caption tracking-[0.14em] text-[var(--ink-2)] uppercase";

export const clineActions = "flex flex-wrap items-center justify-between gap-4";

export const clineQty =
  "inline-flex items-center overflow-hidden rounded-full border border-[var(--line)] [&_button]:inline-flex [&_button]:size-[34px] [&_button]:cursor-pointer [&_button]:items-center [&_button]:justify-center [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-[var(--ink)]! [&_button]:[font:inherit]! [&_button]:hover:bg-[var(--cream-2,#f3ebda)] [&_span]:min-w-7 [&_span]:text-center [&_span]:text-caption [&_span]:font-semibold";

export const clineRemove =
  "cursor-pointer border-0 border-b border-[var(--line)] bg-transparent px-0 py-1.5 text-caption tracking-[0.12em] text-[var(--ink-2)] uppercase [font:inherit]! hover:border-[var(--ink)] hover:text-[var(--ink)]";

/** Scrolls with the page, like the checkout summary. */
/**
 * Desktop: stays under the header while the shopper scrolls the lines, so the total and "Proceed
 * to checkout" never leave the screen (QA-73). Promo code and gift card fold to one line each so it
 * fits under the header on a laptop; never an inner scroll (it hid the checkout button).
 */
export const cartSummary =
  `${surfaceCard} ${surfaceCardPad} flex min-w-0 flex-col gap-0 max-[860px]:static min-[861px]:row-span-2 min-[861px]:sticky min-[861px]:top-[calc(var(--site-header-h,9.25rem)+12px)] min-[861px]:self-start`;

export const cartSummaryTitle =
  "m-0 mb-[18px] border-b border-[var(--line)] pb-3.5 font-sans text-body-sm font-medium tracking-[0.02em] text-[var(--ink)] capitalize";

export const cartTotals =
  "m-0 mb-5 border-b border-[var(--line)] pb-[18px] [&>div]:flex [&>div]:items-baseline [&>div]:justify-between [&>div]:gap-3 [&>div]:py-1.5 [&>div]:text-label [&>div]:leading-[1.4] [&_dt]:m-0 [&_dt]:font-normal [&_dt]:text-[var(--ink-2)] [&_dd]:m-0 [&_dd]:font-normal [&_dd]:text-[var(--ink)] [&_dd]:[font-variant-numeric:tabular-nums]";

/** The Total: one step above its rows and never bold, as at checkout. */
export const cartTotalsLine =
  "mt-1 border-t border-[var(--line)] pt-3! [&_dt]:font-sans [&_dt]:text-body-sm [&_dt]:font-medium! [&_dt]:tracking-[0.01em] [&_dt]:text-[var(--ink)]! [&_dt]:capitalize [&_dd]:text-body-sm [&_dd]:font-medium!";

export const cartCta =
  "mt-1 mb-3 box-border flex w-full max-w-full min-h-12 cursor-pointer items-center justify-center gap-2 self-stretch overflow-hidden rounded-full border-0 bg-[var(--copper)]! px-5 py-0 font-sans! text-label! leading-[1.2]! font-medium! tracking-[0.02em] whitespace-nowrap text-white! capitalize no-underline transition-colors duration-[var(--dur,0.2s)] ease-[var(--ease,ease)] hover:bg-[var(--copper-deep)]! hover:text-white! relative aria-busy:cursor-progress";

export const cartCtaDisabled = "pointer-events-none opacity-45";

export const cartCtaInline = "mx-auto max-w-[320px]";

export const cartCtaGlyph = "shrink-0 text-[0.95em] leading-none font-normal";

/** Tabby, Tamara and points notes after the two summary buttons, spaced from them and each other (C108). */
export const cartLateNotes = "flex flex-col gap-3 empty:hidden [&:not(:empty)]:mb-4";

export const cartContinue =
  "mb-4 box-border inline-flex min-h-11 w-full items-center justify-center self-stretch rounded-full border border-[var(--line)] bg-transparent px-4 py-0 font-sans! text-label! leading-[1.2]! font-medium! tracking-[0.02em] text-[var(--ink)]! capitalize no-underline hover:border-[var(--copper)] hover:text-[var(--copper)]!";

export const cartHint =
  "my-1.5 text-label leading-[1.5] text-[var(--ink-2)] [&_strong]:text-[var(--ink)]";

export const cartBadges =
  "mt-[18px] flex flex-wrap items-center gap-x-2.5 gap-y-2 border-t border-[var(--line)] pt-[18px] text-caption tracking-[0.06em] text-[var(--ink-2)] uppercase";

/** Empty bag page: the drawer's empty message in a card, then left-aligned rails. */
export const cartEmptyState = "flex flex-col gap-2 pb-[clamp(2.5rem,5vw,4rem)]";

export const cartEmptyHero =
  "mb-2 flex flex-col items-center rounded-[8px] border border-[var(--line)] bg-white px-6 py-10 text-center shadow-[0_8px_28px_rgba(0,0,0,0.04)]";

/**
 * Recovery rails carry the drawer's 22px gutter; pull them flush with the page
 * column on the reading side (logical margin: in Arabic a left margin pushed
 * the rail past the screen edge and the page scrolled sideways).
 */
export const cartEmptyRails = "-ms-4 min-w-0";

export const cartEmptyNote = "m-0 mb-3 text-label text-[rgb(33_33_33/0.62)]";

export const couponBox = "mb-[18px] min-w-0 border-b border-[var(--line)] pb-4";

export const couponLabel =
  "m-0 mb-2 font-sans text-label font-medium tracking-[0.02em] text-[var(--ink)] capitalize";

/**
 * "+ Redeem a gift card": the line that opens its field (a full touch target). Open, it is the field's
 * heading, as "Promo code" is, with no symbol (owner, 2026-12-17).
 */
export const couponOpenLink =
  "flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 font-sans text-body-sm font-medium text-copper [&::-webkit-details-marker]:hidden group-open/fold:mb-2 group-open/fold:min-h-0 group-open/fold:text-caption group-open/fold:tracking-[0.08em] group-open/fold:text-[var(--ink)] group-open/fold:capitalize";

/**
 * Promo code, gift card and points: the site's one text field (field-box / field-text, QA-51), as
 * the delivery fields use it (user, 2026-12-15: the code fields had their own 0.5px grey edge).
 */
export const couponForm =
  "flex min-w-0 items-stretch gap-2 [&_button]:min-h-[46px] [&_button]:shrink-0 [&_button]:cursor-pointer [&_button]:rounded-full [&_button]:border-0 [&_button]:bg-[var(--copper)]! [&_button]:px-4 [&_button]:py-0 [&_button]:font-sans! [&_button]:text-caption! [&_button]:leading-none! [&_button]:font-medium! [&_button]:tracking-[0.02em] [&_button]:whitespace-nowrap [&_button]:text-white! [&_button]:capitalize [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-55 [&_input]:w-auto [&_input]:min-w-0 [&_input]:flex-1 [&_input]:field-box [&_input]:field-text";

export const couponApplied =
  "mb-2.5 grid grid-cols-[1fr_auto] items-center gap-x-2.5 gap-y-1.5";

export const couponAppliedName = "m-0 text-body-sm font-semibold text-[var(--ink)]";

export const couponAppliedCode =
  "mt-0.5 mb-0 text-caption tracking-[0.04em] text-[var(--ink-2)] uppercase";

export const couponAppliedAmt = "text-body-sm font-semibold text-[var(--copper)]";

export const couponAppliedRemove =
  "col-span-2 justify-self-start cursor-pointer border-0 bg-transparent p-0 text-caption text-[var(--ink-2)] underline [font:inherit]!";

export const couponError = "mt-2 mb-0 text-caption text-[#b42318]";

export const couponHint = "mt-2 mb-0 text-caption text-[var(--ink-2)]";

export const couponCheck =
  "mt-2 inline-block cursor-pointer border-0 bg-transparent p-0 text-caption text-[var(--ink)] underline [font:inherit]! disabled:cursor-wait disabled:opacity-55";

export const promoAppliedList =
  "m-0 mb-3 list-none rounded-lg border border-[rgb(33_33_33/0.1)] px-4 py-3";

export const promoAppliedHeading =
  "pb-1 text-caption font-bold uppercase tracking-[0.12em] text-[var(--ink-muted,rgb(33_33_33/0.55))]";

export const promoAppliedRow =
  "flex items-baseline justify-between gap-3 border-t border-[rgb(33_33_33/0.08)] py-2 text-label text-[var(--ink)] first-of-type:border-t-0 [&>span:last-child]:shrink-0 [&>span:last-child]:whitespace-nowrap [&>span:last-child]:font-semibold";

export const promoGifts = "mt-1 mb-2 flex flex-col gap-3";

export const promoGiftsAwarded = "flex flex-col";

/** Bag drawer and the chat's bag: a gift is a bag line and has its own gutter, like the lines above it. */
export const promoGiftsDrawer = "flex flex-col";

/** A gift notice or "choose your gift" among the bag's lines: in the lines' gutter. */
export const promoGiftsGutter = "mx-4 my-3";

export const giftDrawerLine =
  `grid min-w-0 grid-cols-[56px_minmax(0,1fr)] items-center gap-3 ${photoCorner} border border-[rgb(33_33_33/0.08)] bg-white p-2.5`;

export const giftDrawerMedia =
  "grid size-14 place-items-center overflow-hidden rounded-[8px] bg-[var(--cream,#faf6ee)] [&_img]:block [&_img]:size-full [&_img]:object-contain";

export const giftDrawerBody = "flex min-w-0 flex-col gap-1.5";

export const giftDrawerMeta = "flex items-center gap-2 text-caption text-[var(--ink-2)]";

export const giftChoiceReveal =
  "animate-gift-choice-rise motion-reduce:animate-none";

/**
 * The gifts as a grid of the collection pages' cards (owner, 2026-12-17): the same tile, name and
 * button on the photo, two across on phones; more rows scroll with the sheet.
 */
export const giftChoiceList =
  "m-0 grid list-none gap-x-5 gap-y-6 p-0 max-[599px]:gap-x-3 [&_li]:relative [&_li]:min-w-0 [&_li]:animate-gift-choice-card motion-reduce:[&_li]:animate-none";

/**
 * The gift's tile: taller than a card grid's (owner, 2026-12-21: "the height of cards is very
 * small"); four across on a wide sheet, two on phones with the collection pages' tall tile.
 */
export const giftChoiceMedia =
  "aspect-[3/4]! cursor-pointer transition-shadow duration-300 max-[599px]:aspect-[5/7]! [@media(hover:hover)]:group-hover/gift:shadow-[0_14px_34px_rgba(60,40,25,0.16)] [&_img]:transition-transform [&_img]:duration-500 [@media(hover:hover)]:group-hover/gift:[&_img]:scale-[1.06] motion-reduce:[&_img]:transition-none";

/** The gift the bag has now: the accent edge on its tile. */
export const giftChoiceChosen = "ring-2 ring-copper";

/** The gift just chosen: its tile pops with a gold glow while the poppers fire (2026-12-21). */
export const giftChoiceAdded = "animate-gift-chosen-pop motion-reduce:animate-none";

/**
 * While the chosen gift has its moment the others step back. Their contents fade, not the cards:
 * the cards' entrance animation holds their opacity.
 */
export const giftChoiceAddedList =
  "[&_li:not([data-added])>*]:opacity-35 [&_li:not([data-added])>*]:transition-opacity [&_li:not([data-added])>*]:duration-300";

/** The poppers' layer over the whole dialog (the scroll area is not its frame: the panel is). */
export const giftChoiceConfetti = confettiLayer;

/** On the photo, always shown: choosing is what this sheet is for. */
export const giftChoiceSelect =
  "absolute inset-x-3 bottom-3 z-[2] mx-auto inline-flex min-h-11 w-fit cursor-pointer items-center justify-center gap-1.5 rounded-full border-0 bg-copper! px-5 py-2.5 text-caption! font-semibold! tracking-[0.055em] whitespace-nowrap text-white! shadow-[0_10px_28px_rgba(42,28,16,0.14)] hover:bg-copper-deep! disabled:cursor-not-allowed disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0";

/** "Not now": the sheet's footer button, an outline pill (full width on phones, as "Apply filters"). */
export const giftChoiceLater = contentModalFooterButton;

/**
 * The steps of an offer in the bag (spend goals, bundle parts), both brands: equal columns, and each step
 * shares its rows with the others (circle, name, spend). A long name shows in full on more lines
 * (owner 2026-12-29: "Free delivery + 10% off + free gi…"), and the spends still stand on one line.
 */
export const offerSteps =
  "grid auto-cols-[minmax(0,1fr)] grid-flow-col grid-rows-[auto_auto_auto] list-none p-0";

export const offerStep =
  "row-span-3 grid min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-subgrid gap-y-0 text-center";

/** Room between two names side by side; a word longer than its column breaks instead of running over. */
export const offerStepName = "block px-1 text-balance [overflow-wrap:anywhere]";

export const promoMarks =
  "m-0 mb-2.5 flex list-none gap-2 overflow-x-auto p-0";

export const promoMark =
  "w-auto max-w-40 min-w-[92px] shrink-0 border border-[rgb(33_33_33/0.12)] bg-transparent px-2.5 py-2 [&_strong]:mt-0.5 [&_strong]:block [&_strong]:text-label [&_strong]:font-semibold";

export const promoMarkComplete = "border-[#2f7d4a]";

export const promoMarkCurrent = "border-[var(--copper,#8c4435)] bg-white";

export const promoMarkState =
  "block text-caption tracking-[0.04em] text-[rgb(33_33_33/0.62)] uppercase";

const shipCopyDrawer =
  "m-0 mb-2 block text-body leading-[1.4] [overflow-wrap:anywhere] text-[var(--ink,#1a1512)]";

const shipCopyBanner = "m-0 mb-1.5 text-caption font-normal text-[var(--ink-2)]";

const shipCopyCheckout =
  "m-0 mb-2 text-caption font-normal tracking-normal text-[var(--ink-2)]";

export const shipBarDrawer =
  "group/ship relative overflow-visible px-4 pt-3.5 pb-0";

export const shipBarBanner =
  "group/ship m-0 mb-[18px] rounded-[8px] border border-[var(--line)] bg-white px-3.5 py-3";

/** The free-delivery bar inside the offer rail: the rail's parent owns the frame and padding. */
export const shipBarInline = "group/ship relative overflow-visible pt-1";

export const shipBarCheckout =
  "group/ship m-0 mb-4 border-b border-[var(--line)] px-0 pt-0 pb-3.5";

export const shipCopy = {
  drawer: shipCopyDrawer,
  banner: shipCopyBanner,
  checkout: shipCopyCheckout,
} as const;

/** "Show 2 more notes" disclosure under the bag's offer notes. */
export const shipMore = "m-0";
export const shipMoreSummary =
  "cursor-pointer list-none underline underline-offset-2 [&::-webkit-details-marker]:hidden";

/** "Free delivery unlocked": the same green on every surface (QA-76 one row). */
export const shipCopyFree = "text-[#2f7d4a]";

export const shipTrack = {
  drawer:
    "relative h-1.5 overflow-hidden rounded-full bg-[rgb(33_33_33/0.08)] group-data-[whoop]/ship:animate-ship-whoop-track motion-reduce:animate-none",
  banner: "h-1.5 overflow-hidden rounded-full bg-[rgba(36,31,27,0.08)]",
  checkout: "h-[5px] overflow-hidden rounded-full bg-[rgba(36,31,27,0.08)]",
} as const;

export const shipFill = {
  drawer:
    "relative h-full w-0 origin-left rounded-[inherit] bg-[var(--copper,#8c4435)] transition-[width,background-color] duration-[350ms] ease-[ease] group-data-[free]/ship:bg-[#2f7d4a] group-data-[whoop]/ship:animate-ship-whoop-bar group-data-[whoop]/ship:after:absolute group-data-[whoop]/ship:after:inset-0 group-data-[whoop]/ship:after:animate-ship-whoop-shine group-data-[whoop]/ship:after:rounded-[inherit] group-data-[whoop]/ship:after:bg-[linear-gradient(105deg,transparent_28%,rgba(255,248,230,0.7)_50%,transparent_72%)] motion-reduce:animate-none motion-reduce:after:hidden",
  banner:
    "h-full w-0 rounded-[inherit] bg-[var(--copper)] transition-[width] duration-[350ms] ease-[var(--ease,ease)] group-data-[free]/ship:bg-[#2f7d4a]",
  checkout:
    "h-full rounded-[inherit] bg-[var(--copper)] transition-[width,background-color] duration-[350ms] ease-[var(--ease,ease)] group-data-[free]/ship:bg-[#2f7d4a]",
} as const;

export type ShipVariant = keyof typeof shipCopy;

export function shipVariant(surface: string): ShipVariant {
  if (surface === "checkout") return "checkout";
  if (surface === "drawer") return "drawer";
  return "banner";
}

export function shipBarClass(variant: ShipVariant): string {
  if (variant === "drawer") return shipBarDrawer;
  if (variant === "checkout") return shipBarCheckout;
  return shipBarBanner;
}
