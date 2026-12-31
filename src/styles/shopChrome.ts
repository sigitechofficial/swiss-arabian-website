/** Tailwind stand-ins for breadcrumbs, collection heads, and the catalog grid. */

import { productGridGap } from "./productCard";

/**
 * Space above the breadcrumb, the same on every page: 6px on phones, 10px on laptops to the
 * eye (the text's own line adds 2px). What follows it keeps the same distance (Swiss Arabian: too much empty space).
 */
export const crumbs = "pt-1 min-[768px]:pt-2";

export const cartCrumbs = crumbs;

const crumbItems =
  "m-0 flex list-none items-center gap-2 p-0 font-normal text-[var(--ink-2,#6b5f53)] [&_a]:text-inherit [&_a]:no-underline [&_a]:transition-colors [&_a]:duration-[var(--dur,0.4s)] [&_a]:ease-[var(--ease,ease)] [&_a:hover]:text-[var(--copper,#8c4435)] [&_li+li]:before:me-2 [&_li+li]:before:text-[var(--line,#d9ccb4)] [&_li+li]:before:content-['/'] [&_li[aria-current=page]]:text-[var(--ink,#241f1b)]";

/**
 * One line (C88), never wider than the page (UAE-G927: a return's crumbs with the order number made
 * the page 429px wide at 390). Each crumb keeps its name on one line; when they do not fit, the
 * current page shortens with "…" first, then the crumbs between; "Home" keeps its width. The current
 * page is shown on phones too (UAE-G896: phones showed a lone "Home"). Crumbs clip only sideways, so
 * each link's tap area reaches above and below the line (UAE-G871: 14px tall links).
 */
export const crumbsList = `${crumbItems} min-w-0 overflow-x-clip text-caption [&_a]:py-[13px] [&_li]:min-w-0 [&_li]:shrink [&_li]:overflow-x-clip [&_li]:text-ellipsis [&_li]:whitespace-nowrap [&_li:first-child]:shrink-0 [&_li[aria-current=page]]:shrink-[4] [&_li[aria-current=page]]:font-normal [&_li[aria-current=page]]:text-[var(--ink-2,#6b5f53)]`;

/** Same plain crumbs as every other page: the current page is not bolded or darkened. */
export const checkoutCrumbsList = crumbsList;

export const cartCrumbsList = crumbsList;

/**
 * A collection's banner and title: the same distance from the breadcrumb above as to the filters
 * below, as around "Checkout" and "Your Bag" (owner, 2026-12-26). The filter bar brings 8px of its
 * own on phones, so less is added there (catalogHeadPhone).
 */
export const collectionHead = "bg-[var(--cream,#faf6ee)] pb-3";

export const collectionHeadFlush = "bg-[var(--cream,#faf6ee)] pb-0";

export const collectionHero =
  "mt-2 min-[768px]:mt-3 grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] overflow-hidden rounded-[4px] border border-[var(--line,#d9ccb4)] bg-white max-[860px]:grid-cols-1";

/** The title panel alone, full width: a banner with no photo beside it. */
export const collectionHeroSolo =
  "mt-2 min-[768px]:mt-3 grid grid-cols-1 overflow-hidden rounded-[4px] border border-[var(--line)] bg-white";

/** Store banner artwork (wide): full width, natural height, never cropped. */
export const collectionBanner =
  "mt-2 min-[768px]:mt-3 block overflow-hidden rounded-[4px] border border-[var(--line)] bg-white";

/**
 * Never cropped, on phones too: the store's art has words printed near its top and bottom edges. A
 * height limit was tried and refused because it cut them (owner, 2026-12-26).
 */
export const collectionBannerImage = "block h-auto w-full";

/** Title panel under a wide banner (no side image). */
export const collectionHeroWide =
  "mt-3 grid grid-cols-1 overflow-hidden rounded-[4px] border border-[var(--line)] bg-white";

export const collectionHeroMedia =
  "h-full max-h-[clamp(360px,48vh,480px)] min-h-[clamp(280px,36vh,420px)] w-full object-cover object-[center_42%] max-[860px]:max-h-[320px] max-[860px]:min-h-[260px]";

/**
 * The title under a wide store banner: a compact heading on the page, not a second dark block
 * (Azure dev QA-15: banner plus an ~85px black title box took 1.5 screens before the first product).
 */
export const collectionHeroWideBare = "mt-3 grid grid-cols-1";
export const collectionHeroPanelBare =
  "flex flex-col items-center justify-center gap-[0.15rem] px-[clamp(1rem,3vw,2rem)] py-0 text-center text-[var(--ink)]";

export const collectionHeroPanel =
  "flex flex-col items-center justify-center gap-[0.15rem] bg-[var(--ink,#241f1b)] px-[clamp(1.5rem,4vw,4.5rem)] py-[clamp(2rem,3.5vw,3.5rem)] text-center text-[var(--cream,#faf6ee)]";

export const collectionEyebrow =
  "m-0 mb-3 text-[length:var(--fs-eyebrow,0.68rem)] font-semibold tracking-[var(--tracking-wide,0.18em)] text-[var(--beige,#e8d8bb)] uppercase";

export const cartEyebrow =
  "m-0 mb-[0.85rem] text-caption font-medium tracking-[0.08em] text-[var(--ink,#241f1b)] uppercase";

/** Eyebrow on cream confirmation / empty states (the page `p` color wins over beige). */
export const stateEyebrow =
  "m-0 mb-3 text-caption font-medium text-[var(--ink-2,#5b5148)]";

export const ocEyebrow =
  "m-0 mb-1.5 text-caption font-medium text-[var(--ink-2,#5b5148)]";

export const collectionTitle =
  "m-0 font-[family-name:var(--font-display)] text-[clamp(2rem,3.6vw,3.15rem)] leading-[1.08] font-medium tracking-[-0.01em]";

/**
 * Around a page's heading ("Checkout", "Your Bag"): the same distance to the eye from the breadcrumb's
 * words above it as to the page below it (owner, 2026-12-26). The words' own lines add a little above,
 * so that margin is the smaller one.
 */
export const pageHeadSpace = "mt-2 mb-3 min-[768px]:mt-3 min-[768px]:mb-4";

export const pageTitle =
  "capitalize m-0 font-[family-name:var(--font-display)] text-[clamp(1.45rem,2.2vw,1.85rem)] leading-[1.08] font-normal tracking-[-0.015em]";

/**
 * Every "nothing here" message (empty bag, no results, page not found, a payment's outcome): 20px
 * everywhere (owner 2026-12-31: "why so big"; they were 24-36px).
 */
export const stateTitleSize = "text-title leading-[1.25]";

/** The icon above an empty message: a brand-tinted circle (owner 2026-12-31: matching icons on every empty page). */
export const stateIcon = "mb-3 grid size-14 place-items-center rounded-full bg-copper/8 text-copper";

export const doneTitle =
  `m-0 mb-4 font-[family-name:var(--font-display)] ${stateTitleSize} font-normal tracking-[-0.015em] text-[var(--ink,#241f1b)]`;

export const ocTitle =
  "m-0 mb-3 font-[family-name:var(--font-display)] text-[clamp(1.35rem,2vw,1.6rem)] leading-[1.1] font-normal tracking-[-0.01em] text-[var(--ink,#241f1b)]";

export const collectionEm = "text-[var(--beige,#e8d8bb)] not-italic";

export const cartEm = "text-[var(--ink,#241f1b)] not-italic";

export const ocEm = "text-[var(--copper,#8c4435)] not-italic";

export const doneEm = "text-[var(--copper,#8c4435)] not-italic";

export const collectionIntro =
  "mt-[0.9rem] max-w-measure-52 text-label leading-[1.6] text-[rgba(250,246,238,0.78)]";

export const cartLede =
  "mt-4 max-w-measure-48 text-label leading-[1.55] font-normal text-[var(--ink-2,#5b5148)]";

export const stateIntro =
  "m-0 mb-6 max-w-none text-body leading-[1.7] text-[var(--ink-2,#5b5148)]";

export const gridBand = "bg-[var(--cream,#faf6ee)] pt-0 pb-[clamp(3rem,6vw,5rem)]";

/** No space of its own above: what stands over the grid (filters and sort, a heading) brings it. */
export const productGrid =
  `m-0 grid list-none grid-cols-[repeat(3,minmax(0,288px))] p-0 max-[1080px]:grid-cols-2 max-[560px]:grid-cols-2 max-[767px]:grid-flow-row-dense ${productGridGap}`;

export const wishlistBand = "bg-transparent p-0";

export const wishlistGrid =
  `m-0 grid list-none grid-cols-[repeat(4,minmax(0,288px))] p-0 max-[1080px]:grid-cols-3 max-[860px]:grid-cols-2 ${productGridGap}`;

/** The offer card's slot: one product slot from 768px; both columns on phones (QA-103). */
export const catalogOfferTile =
  "flex min-w-0 max-[767px]:col-span-2 [&>a]:w-full [&>a]:flex-1 [&>article]:w-full [&>article]:flex-1";

export const searchProductGrid = `${productGrid} ![grid-template-columns:repeat(4,minmax(0,1fr))] max-[1080px]:![grid-template-columns:repeat(3,minmax(0,1fr))] max-[720px]:![grid-template-columns:repeat(2,minmax(0,1fr))]`;

export const offerProductGrid = `${productGrid} ![grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr))]`;

/**
 * The shop's content card: white on the cream page, the large corner radius and the soft shadow of
 * the bag and checkout summaries, so a block of content reads apart from the page (user,
 * 2026-12-15: return terms "exact same as we have on other pages"). 8px corners, as the product photos
 * in it (owner, 2026-12-26).
 */
export const surfaceCard = "rounded-[8px] bg-white shadow-[0_8px_28px_rgba(0,0,0,0.04)]";

/** The space inside every white card, all four sides: 16px, 8px on phones (owner, 2026-12-25). */
export const surfaceCardPad = "p-4 max-[767px]:p-2";

/** A content modal's footer action ("Not now", "Close"): an outline pill, full width on phones. */
export const contentModalFooterButton =
  "mx-auto flex min-h-12 w-full max-w-[320px] cursor-pointer items-center justify-center rounded-full border border-solid border-current bg-transparent px-6 text-label! font-medium! tracking-[0.08em] text-[var(--ink)] uppercase hover:bg-[rgba(33,33,33,0.05)] max-[599px]:max-w-none";
