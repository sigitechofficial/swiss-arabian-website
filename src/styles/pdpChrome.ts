import { productGridGap, tileGround, photoCorner } from "./productCard";
import { headSpace, homeSectionSpace } from "./landingChrome";
import { landingHeadingSize } from "@/styles/headingSize";
import { tapAreaOverlay } from "@/styles/tapArea";

/** Tailwind stand-ins for the product detail page. */

const play = "group-data-[reveal=play]:";

/** The design's stage behind the product (`--pdp-stage`); a brand without it keeps the page's own colour. */
export const pdpHero = "group relative flex items-start bg-(image:--pdp-stage) pb-[clamp(1rem,2vw,1.5rem)]";

/**
 * The breadcrumb's row. On phones it runs edge to edge in the colour the picture's ground starts with,
 * so the row and the picture under it are one area from the header down; it was a strip of the darker
 * stage between the two (owner, 2026-12-26). The row keeps its own place: nothing lies on the picture.
 * Its colour runs 2px on under the picture: where the two met, a hairline of the stage showed through.
 */
export const pdpCrumbs =
  "py-2 max-[767px]:-mx-[var(--chrome-edge,1rem)] max-[767px]:bg-[var(--tile-top,transparent)] max-[767px]:shadow-[0_2px_0_var(--tile-top,transparent)] max-[767px]:px-[var(--chrome-edge,1rem)] max-[767px]:py-1";

export const pdpSplit =
  "grid w-full grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-start gap-[clamp(1.5rem,4vw,4rem)] max-[1023px]:grid-cols-1 max-[1023px]:gap-8 max-[767px]:gap-4";

// Phones (QA-39, the owner: "remove the borders, make it full width, move the dots over the
// image"): the picture runs edge to edge (out of the page's side padding), without a frame, and its
// dots sit on the picture's bottom edge.
export const pdpStage =
  "flex min-w-0 flex-row items-stretch justify-center gap-3 overflow-clip max-[767px]:-mx-[var(--chrome-edge,1rem)] max-[767px]:flex-col max-[767px]:items-center [--bottle-h:min(62svh,500px)] max-[767px]:[--bottle-h:min(52svh,420px)] min-[1024px]:sticky min-[1024px]:top-[var(--site-header-h,9.25rem)] min-[1024px]:self-start";

/**
 * The main image's column: exactly as wide as the square image (the stage width less the
 * thumbnails and the gap, capped at --bottle-h), so the thumbnails sit right beside the image and
 * the pair is centred together instead of the image floating in a wider column.
 */
export const pdpProduct =
  "relative flex w-[min(calc(100%-4.25rem),var(--bottle-h))] max-[767px]:w-full max-[767px]:touch-pan-y min-w-0 flex-none items-center justify-center [--bottle-h:inherit]";

/**
 * The main image box is square, as the catalogue's product images are (bottle shots and the
 * lifestyle / banner images alike), filling its column (see pdpProduct), so it never grows
 * taller than --bottle-h allows. A box of another shape cropped every photo (the sides on phones,
 * the top and bottom on tablets and laptops). No border at any width (owner, 2026-12-17).
 */
export const pdpFrame =
  `${tileGround} ` +
  `relative z-[1] aspect-square w-full overflow-hidden ${photoCorner} max-[767px]:rounded-none`;

/** "Out Of Stock" on the photo: the cards' square sand label, one step larger (owner, 2026-12-28). */
export const pdpStockChip =
  "pointer-events-none absolute top-3 start-3 z-[3] bg-[var(--beige)] px-3 py-1.5 text-caption font-medium tracking-[0.12em] text-[var(--ink)] capitalize";

/** The whole photo, never cut: an image that is not square is fitted inside the box. */
export const pdpBottle = `absolute inset-0 h-full w-full object-contain filter-[drop-shadow(0_20px_40px_rgb(70_45_25/0.28))] ${play}animate-pdp-bottle ${play}opacity-0 motion-reduce:transform-none motion-reduce:animate-none! motion-reduce:opacity-100! motion-reduce:filter-[drop-shadow(0_20px_40px_rgb(70_45_25/0.28))]!`;

export const pdpGlow = `pointer-events-none absolute top-1/2 left-1/2 z-0 mt-[calc(var(--bottle-h)*-0.75)] ml-[calc(var(--bottle-h)*-0.75)] aspect-square w-[calc(var(--bottle-h)*1.5)] rounded-full bg-[radial-gradient(circle,rgba(255,248,235,0.55)_0%,rgba(235,222,198,0.22)_40%,rgba(235,222,198,0)_70%)] blur-[26px] ${play}animate-pdp-glow ${play}opacity-0 motion-reduce:animate-none! motion-reduce:opacity-100! motion-reduce:transform-none`;

export const pdpFloor =
  "pointer-events-none absolute bottom-[calc(var(--bottle-h)*-0.03)] left-1/2 z-0 h-[calc(var(--bottle-h)*0.1)] w-[calc(var(--bottle-h)*0.62)] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgb(232_213_174/0.26)_0%,rgb(232_213_174/0.08)_45%,rgb(232_213_174/0)_72%)] blur-[10px]";

export const pdpMist = `pointer-events-none absolute inset-0 z-[2] opacity-0 ${play}opacity-100 motion-reduce:hidden`;

const puff =
  "absolute left-[49%] aspect-square scale-[0.2] rounded-full bg-[radial-gradient(circle,rgba(255,252,246,0.6)_0%,rgba(255,250,240,0.28)_42%,rgba(255,250,240,0)_70%)] opacity-0";
const puffSize =
  "top-[1%] w-[calc(var(--bottle-h)*0.55)] mt-[calc(var(--bottle-h)*-0.275)] ml-[calc(var(--bottle-h)*-0.275)] blur-[14px]";

export const puffA = `${puff} ${puffSize} ${play}animate-pdp-puff-a`;
export const puffB = `${puff} ${puffSize} ${play}animate-pdp-puff-b`;
export const puffC = `${puff} ${puffSize} ${play}animate-pdp-puff-c`;
export const puffD = `${puff} ${puffSize} ${play}animate-pdp-puff-d`;
export const puffE = `${puff} ${puffSize} ${play}animate-pdp-puff-e`;
export const puffCore = `${puff} top-[1%] w-[calc(var(--bottle-h)*0.4)] mt-[calc(var(--bottle-h)*-0.2)] ml-[calc(var(--bottle-h)*-0.2)] blur-[9px] ${play}animate-pdp-puff-core`;
export const puffVeil = `${puff} top-[55%] w-[calc(var(--bottle-h)*1.25)] mt-[calc(var(--bottle-h)*-0.625)] ml-[calc(var(--bottle-h)*-0.625)] blur-[28px] ${play}animate-pdp-puff-veil`;

/**
 * The thumbnails beside the main image: exactly as tall as the (square) image, scrolling inside
 * it. `contain: size` keeps the list's own length from stretching the row, so the row is the
 * image's height and the column stretches to it.
 */
/** Phones: no thumbnail column (it took a fifth of the width); the picture swipes, with dots (C88). */
export const thumbsCol =
  "max-[767px]:hidden z-[3] flex w-14 flex-none flex-col items-center self-stretch [contain:size]";

export const thumbs =
  "flex min-h-0 w-full flex-1 flex-col flex-nowrap items-center gap-[0.45rem] overflow-x-hidden overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [mask-image:linear-gradient(to_bottom,#000_0%,#000_calc(100%-52px),transparent_100%)] [&::-webkit-scrollbar]:hidden";

export const thumb =
  `${tileGround} ` +
  `block size-[52px] flex-none cursor-pointer overflow-hidden ${photoCorner} border border-[rgb(36_31_27/0.14)] bg-[#f4ead8] p-0 text-[#2a201a]! transition-[border-color,box-shadow] duration-200 ease-linear focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper`;

export const thumbActive = "border-copper shadow-[0_0_0_1px_var(--copper)]";

export const thumbImg = "block h-full w-full object-cover";

export const thumbsNext =
  "mt-[-0.35rem] flex size-7 flex-none cursor-pointer items-center justify-center rounded-full border border-[rgb(36_31_27/0.12)] bg-[rgb(255_252_247/0.72)] p-0 text-[var(--ink,#241f1b)]! shadow-[0_4px_12px_rgb(70_45_25/0.08)] hover:border-copper! hover:text-copper! focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper [&_svg]:size-4";

/**
 * Short laptop screens and phones: slightly tighter down to the buy row, so "Add to bag" shows when
 * the page opens (phones: owner, 2026-12-26).
 */
export const pdpPanel =
  "relative z-[3] flex max-w-[34rem] flex-col gap-4 max-[767px]:gap-3 [@media_(min-width:1024px)_and_(max-height:700px)]:gap-3 text-[#2a201a] max-[1023px]:max-w-none";

/** Smaller name and price (owner, 2026-12-31): at most 24px on laptops, 18px on phones. */
const pdpNameSize =
  "m-0 text-[clamp(1.25rem,1.8vw,1.5rem)] leading-[1.15] font-normal tracking-[-0.01em] text-[#2a201a] max-[767px]:text-title-sm max-[767px]:font-medium";

export const pdpName = `${pdpNameSize} font-[family-name:var(--font-display)]`;

export const pdpFormat = "m-0 text-body text-[#6f6152]";

export const pdpRating =
  "mb-[0.7rem] max-[767px]:mb-0 [@media_(min-width:1024px)_and_(max-height:700px)]:mb-0 inline-flex items-center gap-2 text-caption text-[#6f6152] no-underline hover:text-copper [&_strong]:font-semibold [&_strong]:text-[#2a201a]";

export const pdpChips = "m-0 flex list-none flex-wrap gap-1.5 p-0";

/** Smaller note pills (owner 2026-12-31): caption text, tighter padding. */
export const pdpChip =
  "inline-flex items-center gap-[0.3125rem] rounded-full border border-[var(--line,#d9ccb4)] bg-white px-[0.625rem] py-[0.25rem] text-caption leading-[1.3] text-[#2a201a]";

export const pdpDot = "size-[7px] flex-none rounded-full";

export const pdpPromises = "m-0 max-[767px]:-my-1 list-none p-0";

/**
 * The price's line is as tall as the price itself. In a plain paragraph a reduced price (smaller text)
 * stood in the full price's 45px line, which read as an empty gap under the name. One height for every
 * kind of price, so nothing below moves when this shopper's price arrives.
 */
export const pdpPrice =
  "m-0 flex min-h-[1.1em] flex-wrap items-center gap-x-2 text-title leading-[1.1] font-normal tracking-[-0.01em] max-[767px]:text-body-lg max-[767px]:font-medium";
/* The price weighs as the name and sits a step under it (owner 2026-12-31): 20px laptops, 16px phones. */

/** A reduced price: 24px, the price before it 16px beside it (owner, 2026-12-26: it was 16px, half a full price) and lighter (owner, 2026-12-28).
 * On phones the name and every kind of price are 20px, medium (owner, 2026-12-28). */
export const pdpPriceReduced = "text-body-lg data-[promo-price-pair]:text-title max-[767px]:data-[promo-price-pair]:text-body-lg [&_s]:text-body [&_s]:font-normal! [&_span]:font-normal! max-[767px]:[&_span]:font-medium!";

export const pdpPromise =
  "flex items-start gap-[0.625rem] py-[0.45rem] [@media_(min-width:1024px)_and_(max-height:700px)]:py-1 text-label text-[#6f6152] [&_strong]:text-[#2a201a] [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-copper";

export const pdpStatus = "m-0 min-h-5 text-label text-copper";

/** On phones the buy row carries 10px of its own above and below (docked it needs them): not a gap too. */
export const buySlot = "max-[767px]:block max-[767px]:-my-2";

/**
 * The buy row. On phones it runs edge to edge with the page gutter inside it: in the page by
 * bleeding over the gutter (pdpBuyInline), docked at the bottom by spanning the screen
 * (pdpBuyDocked). Never both: the bleed margin on the fixed bar shifted it a gutter to the left
 * (stepper on the left edge, heart 2 gutters from the right).
 */
/**
 * The buy row wraps when it has no room (a 280px phone, or large text, UAE-G873): the button then
 * moves under the stepper at full width instead of running out of the screen.
 */
export const pdpBuy =
  "m-0 flex flex-wrap gap-3 max-[767px]:z-40 max-[767px]:gap-2 max-[767px]:border-t max-[767px]:px-[var(--chrome-edge,1rem)] max-[767px]:pt-[0.625rem]";

/**
 * In the page it lies on the section's own colour, as on a desktop; the border keeps its height the same.
 * No safe-area room here: iPhone Safari turns that inset on (34px) once its toolbar shrinks on scroll,
 * which opened a gap under the row (owner, 2026-12-26).
 */
export const pdpBuyInline = "max-[767px]:pb-[0.625rem] max-[767px]:-mx-[var(--chrome-edge,1rem)] max-[767px]:border-transparent";

/** Over the page's content it needs its own ground and edge. */
export const pdpBuyDocked =
  "max-[767px]:pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] max-[767px]:border-[var(--line,#d9ccb4)] max-[767px]:bg-[var(--cream,#faf6ee)] max-[767px]:below-bar-fill max-[767px]:fixed max-[767px]:inset-x-0 max-[767px]:bottom-0 max-[767px]:m-0 max-[767px]:box-border max-[767px]:w-full";

export const pdpQty =
  "inline-flex flex-none items-center rounded-full border border-[var(--line,#d9ccb4)] bg-white max-[767px]:flex-none";

export const pdpQtyBtn =
  "inline-flex h-11 w-10 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-[#2a201a]! disabled:cursor-not-allowed disabled:text-[rgba(42,32,26,0.35)]! max-[767px]:h-10 max-[767px]:w-[36px] [&_svg]:size-4";

export const pdpQtyValue =
  "min-w-[2ch] text-center text-body font-medium text-[#2a201a]";

export const pdpAdd =
  /* Smaller buy row (owner 2026-12-31): 44px, 12px text; phones 40px. */
  "inline-flex min-h-11 flex-[1_1_12rem] flex-wrap items-center justify-center gap-x-1.5 cursor-pointer rounded-full border border-copper! bg-copper! px-5 text-caption! font-medium! tracking-[var(--tracking-mid,0.08em)] text-white! uppercase transition-[background-color,border-color] duration-[var(--dur,0.4s)] ease-[var(--ease,ease)] hover:border-copper-deep! hover:bg-copper-deep! disabled:cursor-not-allowed disabled:opacity-55 max-[767px]:min-w-[min(100%,9rem)] max-[767px]:flex-[1_1_auto] max-[767px]:flex-col max-[767px]:gap-0 max-[767px]:min-h-10 max-[767px]:px-3 max-[767px]:leading-[1.25] max-[767px]:text-caption! max-[767px]:tracking-[0.04em]";

export const pdpWish =
  "inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-full border border-[var(--line,#d9ccb4)] bg-white text-[#2a201a]! transition-[border-color,color] duration-[var(--dur,0.4s)] ease-[var(--ease,ease)] hover:border-[#2a201a] aria-pressed:border-[#d4576f]! aria-pressed:text-[#d4576f]! max-[767px]:size-10 [&_svg]:size-5 aria-pressed:[&_svg]:fill-current";

/**
 * The space above and below every product page section: the home page's own (owner, 2026-12-25; was
 * 32px on phones and 48px on laptops). Under a heading it is the home page's too (`headSpace`).
 */
export const pdpSectionSpace = homeSectionSpace;

export const composition =
  `bg-[var(--cream,#faf6ee)] ${pdpSectionSpace} text-[var(--ink,#241f1b)]`;

export const compositionEyebrow =
  "text-caption font-semibold tracking-[var(--tracking-wide,0.18em)] text-copper uppercase";

/** A section's one heading: no small label above it saying the same thing (Swiss Arabian, 2026-12-24). */
/** Phones: the page's sections in one row, under the header once the buying part has passed (`PdpSectionBar`). */
export const sectionBar =
  "fixed inset-x-0 top-[var(--listing-sticky-top,var(--site-header-h,6.5rem))] z-[90] border-b border-[var(--line)] bg-[var(--cream)] transition-[opacity,visibility] duration-200 motion-reduce:transition-none min-[768px]:hidden";

export const sectionBarOpen = "visible opacity-100";
/** Out of sight, of the keyboard's way and of a screen reader's. */
export const sectionBarAway = "invisible opacity-0";

export const sectionBarList =
  "m-0 flex list-none gap-3.5 overflow-x-auto px-[var(--chrome-edge,1rem)] py-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

export const sectionBarLink =
  "relative flex h-11 items-center text-label whitespace-nowrap text-[var(--ink-2)] no-underline after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-transparent after:content-[''] aria-[current]:font-medium aria-[current]:text-copper aria-[current]:after:bg-copper focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper";

export const compositionTitle =
  `capitalize font-[family-name:var(--font-display)] ${landingHeadingSize} leading-[1.05] tracking-[0.02em] max-[767px]:tracking-[0.01em] max-[767px]:mb-3`;

/** The composition's tabs, from tablets up. */
export const compTabs =
  "mt-2 mb-3 flex flex-wrap gap-x-[0.4rem] gap-y-[0.35rem] border-b border-[var(--line)] max-[767px]:hidden";

export const compTab =
  "mb-[-1px] cursor-pointer appearance-none rounded-t-[6px] border-0 border-b-[3px] border-transparent bg-transparent px-[0.95rem] pt-[0.7rem] pb-[0.75rem] text-label! font-semibold! text-[var(--ink-2)]! transition-[color,border-color,background-color] duration-[var(--dur,0.4s)] ease-[var(--ease,ease)] hover:text-copper!";

export const compTabActive =
  "border-b-copper bg-[rgb(140_68_53/0.1)] font-bold! text-copper!";

/**
 * One table look for Notes, Details, More details and Shipping (owner, 2026-12-27): every value
 * starts at the same place, whatever the tab. `--comp-label-chars` is the longest label's length in
 * the page's language, so no label wraps on laptops; phones keep more room for the values.
 */
export const compLabelColumn =
  "[--comp-label:8rem] min-[768px]:[--comp-label:max(10rem,calc(var(--comp-label-chars,0)*0.65rem))]";

/**
 * Tabs: every panel lies in the same grid cell, so the section is as tall as the tallest one and
 * nothing below moves when they switch (owner, 2026-12-27). Phones: one accordion under a line.
 */
export const compPanels =
  `${compLabelColumn} min-[768px]:grid max-[767px]:border-t max-[767px]:border-[var(--line)]`;

export const compItem =
  "min-w-0 min-[768px]:[grid-area:1/1] max-[767px]:border-b max-[767px]:border-[var(--line)]";

export const compHeading = "m-0 min-[768px]:hidden";

export const compAccBtn =
  "group flex min-h-11 w-full cursor-pointer appearance-none items-center justify-between gap-3 border-0 bg-transparent px-0 py-2 text-start text-label! font-medium! text-[var(--ink,#241f1b)]! focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#241f1b)]";

export const compMark =
  "w-[1em] flex-none text-body-lg leading-none font-normal text-[var(--ink,#241f1b)] before:content-['+'] group-aria-expanded:before:content-['-']";

/** Wide enough to use the page, narrow enough to read (about 80 characters). */
export const compPanel = "min-[768px]:max-w-[52rem] max-[767px]:pb-3";

/** Phones: a closed accordion item. */
export const compPanelClosed = "max-[767px]:hidden";

/** Tabs: a panel that is not chosen keeps its height, out of sight and out of the keyboard's reach. */
export const compPanelInactive = "min-[768px]:invisible";

export const compText = "m-0 text-base leading-[1.6] text-[var(--ink-2)]";

/**
 * "Read more" on the last visible line, never on one of its own (owner, 2026-12-27). Five lines of
 * `compText` are 8rem. The empty box at the end of the text (`compMoreSpace`) is as wide as the
 * button and only its last line counts, so the text and its "…" stop before the button.
 */
export const compMoreTextCut = "m-0 line-clamp-5";

export const compMoreTextInner = "block";

export const compMoreTextOpen = "m-0 inline";

export const compMoreSpace =
  "invisible float-end h-32 ps-3 text-label font-semibold whitespace-nowrap [shape-outside:inset(6.5rem_0_0)] before:content-[attr(data-label)]";

export const compMoreButton =
  `${tapAreaOverlay} cursor-pointer appearance-none border-0 bg-transparent p-0 text-label! leading-[1.6rem]! font-medium! whitespace-nowrap text-copper! underline underline-offset-[3px] hover:text-copper-deep! focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper`;

export const compMoreButtonEnd = "absolute! end-0";

/** A list: the last visible row leaves room for the button at its end. */
export const compMoreRows = "[&_dl>div:last-child]:pe-28";

export const compMoreRowsCut = "max-h-32 overflow-hidden";

export const compMoreRowsShort = "[&_dl>div:nth-child(3)]:pe-28 [&_dl>div:nth-child(n+4)]:hidden";

export const compMoreRowsFade = "[mask-image:linear-gradient(to_bottom,black_60%,transparent_85%)]";

export const compCode = "mt-3 text-caption text-[var(--ink-2)]";

export const compRows = "m-0 list-none p-0";

export const compRow =
  "grid grid-cols-[var(--comp-label)_minmax(0,1fr)] items-baseline gap-x-3 border-t border-[var(--line)] py-2 first:border-t-0 first:pt-0";

/** In normal letters, as the values beside it (owner, 2026-12-28; capitals before). */
export const compLabel = "m-0 text-label font-medium text-copper";

export const compValue = "m-0 min-w-0 text-body text-[var(--ink)]";

/** Several links in one value. */
export const compValueLinks = `${compValue} flex flex-wrap gap-x-4 gap-y-1`;

/** A value of a field added in the admin: any length, or a row of pictures. */
export const compValueAny = `${compValue} whitespace-pre-line [overflow-wrap:anywhere] [&_ul]:justify-start!`;

/**
 * "More details" (UAE-G1145) on a collection page, for fields the admin adds. A value
 * may be long (an address, a paragraph): it wraps under its own name instead of pushing it away.
 */
export const moreDetailsList =
  "m-0 p-0 [&_dt]:m-0 [&_dt]:text-label [&_dt]:font-medium [&_dt]:text-copper [&_dd]:m-0 [&_dd]:text-end [&_dd]:text-body [&_dd]:text-[var(--ink)]";

export const moreDetailsRow =
  "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-[var(--line)] py-[0.875rem] first:border-t-0";

export const moreDetailsTerm = "max-w-full";

export const moreDetailsValue =
  "min-w-0 max-w-full whitespace-pre-line [overflow-wrap:anywhere] max-[767px]:basis-full max-[767px]:text-start!";

export const moreDetailsLink =
  "text-copper underline underline-offset-[3px] hover:text-copper-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper";

export const compLink = `${tapAreaOverlay} ${moreDetailsLink}`;

export const moreDetailsImages = "m-0 flex list-none flex-wrap justify-end gap-3 p-0 max-[767px]:justify-start";

export const moreDetailsImage = "block h-auto max-w-[10rem] rounded-[6px] border border-[var(--line)] bg-cream object-contain";

export const moreDetailsItems = "m-0 flex list-none flex-wrap justify-end gap-x-4 gap-y-1 p-0 max-[767px]:justify-start";

/** The block on a collection page, under the collection's description: a short band of its own. */
export const moreDetailsBlock = "max-w-[48rem] pt-2 pb-8";

export const moreDetailsHeading =
  "m-0 mb-2 text-caption font-semibold tracking-[var(--tracking-wide,0.18em)] text-copper uppercase";

export const reviews =
  `scroll-mt-[calc(var(--site-header-h,9.25rem)+12px)] bg-[var(--cream,#faf6ee)] ${pdpSectionSpace} text-[var(--ink,#241f1b)]`;

export const reviewsHead =
  `${headSpace} flex flex-wrap items-baseline justify-between gap-6`;

export const reviewsCopy = "min-w-0 flex-[1_1_16rem]";

export const reviewsTitle =
  `capitalize font-[family-name:var(--font-display)] ${landingHeadingSize} leading-[1.1] tracking-[0.02em] max-[767px]:tracking-[0.01em]`;

export const reviewsEmpty =
  "m-0 max-w-measure-42 text-body leading-[1.6] text-[var(--ink-2,#6b5f53)]";

export const reviewsActions = "flex flex-none items-center gap-4";

export const reviewsWrite =
  "m-0 cursor-pointer border-0 border-b border-[rgb(116_83_39/0.45)] bg-transparent px-0 pt-0 pb-[2px] text-caption! font-medium! tracking-[var(--tracking-mid,0.08em)] text-copper! uppercase transition-[border-color] duration-[var(--dur,0.4s)] ease-[var(--ease,ease)] hover:border-b-copper hover:bg-transparent hover:text-copper!";

export const reviewsList =
  "m-0 flex list-none gap-3 overflow-x-auto overflow-y-hidden scroll-smooth p-0 pb-[0.35rem] [scrollbar-width:none] snap-x snap-mandatory [&::-webkit-scrollbar]:hidden";

export const reviewsItem =
  "flex min-h-[8.5rem] w-[16.5rem] flex-none snap-start flex-col gap-[0.45rem] rounded-lg bg-[#f3f0ea] px-4 py-[0.9rem] max-[767px]:w-[14.5rem]";

export const reviewsCardTitle = "m-0 mb-[0.35rem] text-body font-semibold";

export const reviewsBody =
  "m-0 line-clamp-3 text-caption leading-[1.45] font-normal text-[var(--ink,#241f1b)]";

export const reviewsMeta =
  "mt-auto text-caption font-medium tracking-[0.06em] text-[var(--ink-2,#5b5148)] uppercase";

export const reviewsNav =
  "m-0 flex items-center gap-[0.35rem] [&_button]:inline-flex [&_button]:size-[1.7rem] [&_button]:cursor-pointer [&_button]:items-center [&_button]:justify-center [&_button]:rounded-full [&_button]:border [&_button]:border-[var(--line,#d9ccb4)] [&_button]:bg-transparent [&_button]:p-0 [&_button]:leading-none [&_button]:text-[var(--ink,#241f1b)]! [&_button:hover]:border-copper! [&_button:hover]:text-copper! [&_svg]:size-[0.85rem]";

export const reviewForm =
  "mb-6 w-full rounded-[4px] border border-[var(--line,#d9ccb4)] bg-white px-[1.4rem] pt-[1.35rem] pb-[1.25rem] [&_label>span:first-child]:text-caption! [&_label>span:first-child]:font-medium! [&_label>span:first-child]:tracking-[0.06em]! [&_label>span:first-child]:text-[var(--ink-2,#5b5148)]! [&_label>span:first-child]:uppercase [&_input]:min-h-[46px] [&_input]:bg-[#fffdf8] [&_input]:px-[14px]! [&_input]:py-[0.7rem]! [&_textarea]:min-h-[120px]! [&_textarea]:resize-y [&_textarea]:bg-[#fffdf8] [&_textarea]:px-[14px]! [&_textarea]:py-[0.7rem]!";

export const reviewIntro =
  "mb-[1.15rem] border-b border-[var(--line,#d9ccb4)] pb-4 [&_[data-heading]]:m-0 [&_[data-heading]]:mb-[0.3rem] [&_[data-heading]]:text-body-lg [&_[data-heading]]:font-semibold [&_p]:m-0 [&_p]:text-label [&_p]:text-[var(--ink-2,#5b5148)]";

export const reviewGrid =
  "grid grid-cols-2 gap-x-[1.1rem] gap-y-4 max-[767px]:grid-cols-1";

export const reviewRating = "flex gap-[0.2rem]";

export const reviewStar =
  "size-9 cursor-pointer border-0 bg-transparent p-0 text-title-lg leading-none text-[var(--line,#d9ccb4)]!";

export const reviewStarOn = "text-[var(--gold,#b98a4b)]!";

export const reviewFoot =
  "mt-[1.15rem] flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line,#d9ccb4)] pt-4 [&_p]:m-0 [&_p]:max-w-[36rem] [&_p]:text-caption [&_p]:text-[var(--ink-2,#5b5148)]";

export const reviewSubmit =
  "min-h-11 cursor-pointer rounded-full border-0 bg-copper! px-[1.4rem] text-caption! font-medium! tracking-[0.08em] text-white! uppercase hover:bg-copper-deep!";

export const reviewErr = "text-caption text-[#b42318]";

export const related = `bg-[var(--cream-2,#f3ebda)] ${pdpSectionSpace}`;

/** A long title wraps and "See all" drops under it on phones, never past the screen (UAE-G944). */
// Phones: title and "See all" on one row, the title smaller (QA-44).
export const relatedHead =
  `${headSpace} flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 max-[767px]:flex-nowrap max-[767px]:items-center max-[767px]:gap-x-3`;

export const relatedTitle =
  `capitalize m-0 min-w-0 [overflow-wrap:anywhere] font-[family-name:var(--font-display)] ${landingHeadingSize} leading-[1.1] tracking-[0.02em] max-[767px]:tracking-[0.01em] text-[var(--ink,#241f1b)]`;

export const relatedEm = "text-inherit not-italic";

export const relatedAll = `${tapAreaOverlay} ` +
  "flex-none border-b border-[rgb(116_83_39/0.45)] pb-[2px] text-label max-[767px]:text-caption font-semibold tracking-[var(--tracking-mid,0.08em)] text-copper uppercase no-underline transition-[border-color] duration-[var(--dur,0.4s)] ease-[var(--ease,ease)] hover:border-b-copper";

export const relatedGrid =
  `m-0 grid list-none grid-cols-4 p-0 max-[900px]:grid-cols-2 ${productGridGap} min-[768px]:gap-x-3`;

export const pdpOos = "flex min-w-0 flex-col gap-3";

export const pdpOosMessage = "m-0";

/** The floating video: at the reading end, its bottom set by PdpPrVideo (above the assistant, UAE-G839). */
export const videoFrame =
  "fixed end-4 z-[80] aspect-[3/4.15] w-[210px] origin-bottom-right overflow-hidden rounded-[18px] bg-[#1a1510] shadow-[0_16px_40px_rgb(0_0_0/0.28)] transition-[width,border-radius] duration-[0.45s] ease-[cubic-bezier(0.22,1,0.36,1)] rtl:origin-bottom-left max-[767px]:w-[132px] max-[767px]:rounded-[14px]";

/** The phone's folded video: a 56px round button with the poster, above the assistant (UAE-G839). */
export const videoPill =
  "fixed end-4 z-[80] grid size-14 cursor-pointer place-items-center overflow-hidden rounded-full border-2 border-white bg-black/80 bg-cover bg-center p-0 text-white shadow-[0_10px_24px_rgb(0_0_0/0.3)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black/60 [&_svg]:size-6 [&_svg]:drop-shadow-[0_1px_2px_rgb(0_0_0/0.6)]";

export const videoExpanded =
  "w-[min(320px,calc(100vw-32px))] max-[767px]:w-[min(220px,calc(100vw-24px))]";

export const videoEl = "block h-full w-full object-cover";

export const videoBtn =
  "absolute grid size-8 cursor-pointer place-items-center border-0 bg-transparent p-0 text-white! focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white [&_svg]:size-4 [&_svg]:text-white [&_svg]:drop-shadow-[0_1px_2px_rgb(0_0_0/0.55)]";

export const videoClose = `${videoBtn} top-1.5 end-1.5`;

export const videoExpand = `${videoBtn} bottom-1.5 start-1.5`;

/* ── Pay-in-4 boxes (Tabby, Tamara) and their dialog ───────────────────────── */

/** One card: the offer and its four-step schedule on top, a button per provider underneath. */
/** One provider's line above the buy row, the same box as Tabby's own snippet. */
export const pdpPayLine =
  "flex min-h-14 w-full cursor-pointer items-center gap-4 rounded-[8px] border border-[var(--line,#d9ccb4)] bg-white px-4 py-3 text-start text-label leading-[1.4] text-[#2a201a] transition-colors duration-200 hover:border-[var(--copper,#8c4435)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--copper,#8c4435)]";

export const pdpPayLineMore = "whitespace-nowrap underline underline-offset-[3px]";

const pdpPayMark =
  "inline-flex h-7 shrink-0 items-center justify-center rounded-md px-2.5 text-body-sm leading-none font-extrabold tracking-[-0.02em] lowercase select-none";

export const pdpPayMarkTamara = `${pdpPayMark} bg-[linear-gradient(100deg,#f8c7a1_0%,#f5a9c6_38%,#b9a9f3_70%,#9fd9f6_100%)] text-[#161616]`;



export const pdpPayTitle =
  "m-0 mt-3 font-[family-name:var(--font-display)] text-title-lg leading-[1.15] font-normal tracking-[-0.01em] text-[#2a201a]";

export const pdpPayLede =
  "m-0 mt-2 text-body-sm leading-[1.55] text-[#6f6152] [&_strong]:font-semibold [&_strong]:text-[#2a201a]";

/** The four payments, each with a quarter-by-quarter filling ring. */
export const pdpPayPlan =
  "m-0 mt-5 grid list-none grid-cols-4 gap-2 rounded-[10px] border border-[var(--line,#d9ccb4)] bg-white p-3.5 max-[420px]:grid-cols-2";

export const pdpPayStep = "flex flex-col items-center gap-1.5 text-center";

export const pdpPayRing = "size-9 rounded-full";

export const pdpPayAmount =
  "m-0 text-label font-semibold whitespace-nowrap text-[#2a201a]";

export const pdpPayWhen = "m-0 text-caption text-[#6f6152]";

export const pdpPayHeading =
  "m-0 mt-6 text-caption font-semibold tracking-[0.14em] text-[#2a201a] uppercase";

export const pdpPaySteps =
  "m-0 mt-3 flex list-none flex-col gap-2.5 p-0 text-label leading-[1.5] text-[#6f6152] [counter-reset:pay] [&_li]:flex [&_li]:items-start [&_li]:gap-3 [&_li]:[counter-increment:pay] [&_li]:before:mt-px [&_li]:before:grid [&_li]:before:size-5 [&_li]:before:shrink-0 [&_li]:before:place-items-center [&_li]:before:rounded-full [&_li]:before:bg-[rgb(140_68_53/0.1)] [&_li]:before:text-caption [&_li]:before:font-semibold [&_li]:before:text-[var(--copper,#8c4435)] [&_li]:before:content-[counter(pay)]";

export const pdpPayNote =
  "m-0 mt-5 text-caption leading-[1.55] text-[rgb(42_32_26/0.55)]";

export const pdpPaySoon =
  "m-0 mt-4 rounded-[8px] bg-[rgb(140_68_53/0.08)] px-3.5 py-2.5 text-caption leading-[1.5] text-[var(--copper-deep,#6d3428)]";

/** Tabby's own pop-up page, framed. The card only supplies the corners, the close button and the height. */
export const pdpPayFrameDialog =
  "relative flex h-[min(88vh,720px)] w-[min(460px,100%)] flex-col overflow-hidden rounded-[18px] bg-[#f2f2f0] shadow-[0_24px_60px_rgba(24,20,17,0.22)]";

export const pdpPayFrame = "min-h-0 w-full flex-1 border-0";

export const pdpPayFrameClose =
  "absolute end-3 top-3 z-[1] grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-white text-[#161616] shadow-[0_2px_10px_rgba(24,20,17,0.14)] transition-colors hover:bg-[#f2f2f0]";

export const pdpPayFrameSoon =
  "m-0 shrink-0 border-t border-[rgb(24_20_17/0.08)] bg-white px-5 py-3 text-center text-caption leading-[1.5] text-[var(--copper-deep,#6d3428)]";

export const pdpPayDone =
  "mt-5 inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--copper,#8c4435)] text-label font-semibold text-white transition-colors [font:inherit] hover:bg-[var(--copper-deep,#6d3428)]";

/* ── Share row (WhatsApp, Facebook, X, Pinterest, copy link) ──────────────── */

export const pdpShare = "flex flex-wrap items-center gap-x-3 gap-y-2";

export const pdpShareLabel =
  "text-caption leading-none font-semibold tracking-[0.18em] text-[#6f6152] uppercase";

export const pdpShareList = "m-0 flex list-none items-center gap-1.5 p-0";

export const pdpShareBtn =
  "inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-[var(--line,#d9ccb4)] bg-transparent p-0 text-[#6f6152]! no-underline transition-[border-color,color] duration-[var(--dur,0.4s)] ease-[var(--ease,ease)] hover:border-copper! hover:text-copper! focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper [&_svg]:size-4";

export const pdpShareStatus = "text-caption text-copper";

/** The name with the share button at its end. */
export const pdpNameRow = "flex items-start justify-between gap-3 [&>h1]:min-w-0";

/** No taller than the name's own line, so the button adds no space around it. */
export const pdpShareMenu = "relative -my-[5px] flex-none min-[1024px]:-my-px";

/** Looks like the heart beside "Add to bag" (`pdpWish`; owner, 2026-12-26). 36px to see, 44px to tap. */
export const pdpShareOpen =
  "relative inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-white p-0 text-[var(--ink)]! transition-[border-color] duration-[var(--dur,0.4s)] ease-[var(--ease,ease)] before:absolute before:-inset-1 before:content-[''] hover:border-[var(--ink)] aria-expanded:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper [&_svg]:size-[18px]";

export const pdpShareOptions =
  "absolute inset-e-0 top-full z-20 m-0 mt-1.5 min-w-44 list-none rounded-[8px] border border-[var(--line)] bg-white p-1 shadow-lg";

export const pdpShareOption =
  "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-[6px] border-0 bg-transparent px-3 text-start text-body-sm whitespace-nowrap text-[var(--ink)]! no-underline hover:bg-[var(--cream)] hover:text-copper! focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper [&_svg]:size-[18px] [&_svg]:flex-none";

/* "What's in the set" (pre-packed set contents and value, UAE-G81). */
export const setContents = `bg-white ${pdpSectionSpace} text-[var(--ink,#241f1b)]`;

export const setList = "mt-4 grid list-none gap-3 p-0 sm:grid-cols-2";

export const setPiece =
  `grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-4 ${photoCorner} border border-[var(--line,#d9ccb4)] p-3`;

export const setPieceThumb =
  `${tileGround} relative block size-[4.5rem] overflow-hidden ${photoCorner} bg-[var(--cream,#faf6ee)] [&_img]:size-full [&_img]:object-contain`;

export const setPieceName =
  "font-[family-name:var(--font-display)] text-title-sm leading-[1.3] text-[var(--ink,#241f1b)] underline-offset-2 hover:underline";

export const setPieceMeta = "mt-1 text-body-sm text-[var(--ink-2,#5b5148)]";

export const setValue =
  "mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-[var(--line,#d9ccb4)] pt-5 text-body text-[var(--ink-2,#5b5148)]";

export const setSaving = "font-semibold text-copper";

export const setNote = "mt-4 text-body-sm text-[var(--ink-2,#5b5148)]";

/**
 * Phones, several pictures: a strip to swipe, one picture at a time, with about 15% of the next one in
 * view (owner, 2026-12-26). Wider screens show the chosen picture alone, so there the strip and its
 * slides draw no box of their own and the picture fills the frame as before.
 */
export const galleryFrame = `${pdpFrame} max-[767px]:aspect-auto`;

export const galleryTrack =
  "m-0 list-none p-0 min-[768px]:contents max-[767px]:flex max-[767px]:snap-x max-[767px]:snap-mandatory max-[767px]:gap-1.5 max-[767px]:overflow-x-auto max-[767px]:overscroll-x-contain max-[767px]:[scrollbar-width:none] max-[767px]:[&::-webkit-scrollbar]:hidden";

/**
 * Each slide paints the frame's own ground at full height, so the pictures (multiplied onto it) show no
 * seam between them.
 */
export const gallerySlide =
  `${tileGround} max-[767px]:relative max-[767px]:w-[85%] max-[767px]:shrink-0 max-[767px]:snap-start max-[767px]:snap-always max-[767px]:last:snap-end`;

export const gallerySlideShown = "min-[768px]:contents";
export const gallerySlideAside = "min-[768px]:hidden";

export const galleryPicture =
  "min-[768px]:contents max-[767px]:relative max-[767px]:aspect-square max-[767px]:overflow-hidden";

/** The whole slide goes to its picture: a tap on the edge of the next one, and every picture by keyboard. */
export const gallerySlideButton =
  "absolute inset-0 z-[1] cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper min-[768px]:hidden";

/**
 * "1 / 15" on the foot of the pictures, in the middle of the strip (owner, 2026-12-26; it had a row of
 * its own under them). One place for every picture: it must not move as the pictures are swiped.
 */
export const galleryCounter =
  "pointer-events-none absolute inset-x-0 bottom-2 z-[4] mx-auto w-fit rounded-full border border-solid border-[var(--line)] bg-white px-2.5 py-0.5 text-caption text-[var(--ink)] tabular-nums min-[768px]:hidden";

/** The opening mist stays over the first picture, not over the middle of the strip. */
export const pdpMistOnStrip = "max-[767px]:end-[15%]";
