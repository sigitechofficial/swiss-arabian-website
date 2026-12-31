/** Tailwind stand-ins for the fixed header, mega menu, and footer. */
import { productTile, photoCorner } from "./productCard";

export const pageContainer =
  "mx-auto w-full max-w-[var(--chrome-content-max,1200px)] px-[var(--chrome-edge,1rem)] min-[1200px]:px-0";

export const skipLink =
  "absolute top-[-3rem] start-4 z-[200] rounded-[2px] bg-[var(--ink,#241f1b)] px-4 py-[0.65rem] text-white transition-[top] duration-200 ease-[var(--ease,ease)] focus:top-4";

export const visuallyHidden = "sr-only";

export const siteHeaderSpacer =
  "pointer-events-none h-[var(--site-header-h,9.25rem)] shrink-0 [overflow-anchor:none]";

/**
 * `data-topbar-hidden` (useNavbarChrome): on the way down the page the header slides up by its top
 * bar, and on phones by its whole height (owner, 2026-12-26). It only slides: its place in the page
 * (`siteHeaderSpacer`) stays, so nothing under it moves.
 */
const siteHeaderBase =
  "fixed inset-x-0 top-0 z-[200] border-b border-[#d9ccb4] bg-[color-mix(in_srgb,#faf6ee_92%,transparent)] font-[family-name:var(--font-sans)] text-body leading-[1.5] text-[#241f1b] backdrop-blur-[10px] [overflow-anchor:none] data-[navbar]:transition-transform data-[navbar]:duration-[0.45s] data-[navbar]:ease-[cubic-bezier(0.22,1,0.36,1)] data-[navbar]:will-change-transform min-[768px]:data-[topbar-hidden=true]:-translate-y-10 max-[767px]:data-[topbar-hidden=true]:-translate-y-full max-[767px]:motion-reduce:transition-none! data-[home=true]:not-data-[scrolled=true]:border-b-0 data-[over-hero=true]:not-data-[scrolled=true]:border-b-0 data-[scrolled=true]:[&_[data-nav-shell]]:py-[0.28rem] data-[navbar=minimal]:data-[scrolled=true]:[&_[data-nav-shell]]:min-h-[72px] data-[scrolled=true]:[&_[data-brand]_img]:scale-[0.94] max-[860px]:data-[scrolled=true]:[&_[data-brand]_img]:scale-[0.92] max-[860px]:data-[scrolled=true]:[&_[data-nav-shell]]:py-[0.22rem] data-[scrolled=true]:[&_[data-search-field]]:scale-[0.96] motion-reduce:[&_*]:transition-none! [&_h1]:m-0 [&_h2]:m-0 [&_h3]:m-0 [&_p]:m-0 [&_:focus-visible:not(.nav-search-input)]:outline-2 [&_:focus-visible:not(.nav-search-input)]:outline-offset-2 [&_:focus-visible:not(.nav-search-input)]:outline-[#8c4435]";

export const topbar =
  "bg-copper font-[family-name:var(--font-sans)] text-caption text-[#f4e7d3] max-[480px]:text-caption";

export const topbarBoutique =
  "relative overflow-visible bg-copper text-white before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:w-[min(18vw,160px)] before:opacity-[0.18] before:content-[''] before:bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.35)_0_1px,transparent_1px_10px),repeating-linear-gradient(-45deg,rgba(255,255,255,0.2)_0_1px,transparent_1px_12px)] after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-[min(18vw,160px)] after:opacity-[0.18] after:content-[''] after:bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.35)_0_1px,transparent_1px_10px),repeating-linear-gradient(-45deg,rgba(255,255,255,0.2)_0_1px,transparent_1px_12px)]";

export const topbarInner =
  "relative z-10 grid min-h-10 grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] items-center gap-3 max-[1200px]:grid-cols-[minmax(0,1fr)_auto] max-[1200px]:gap-2 max-[600px]:grid-cols-[minmax(0,1fr)_auto]! max-[600px]:gap-2 max-[600px]:py-1.5 max-[600px]:min-h-8";

export const topbarInnerBoutique = "min-h-9";

/** Balances the desktop ticker. Hidden once the bar becomes ticker + locale, or it steals the first column and pushes the arrow onto a second line. */
export const topbarSpacer = "max-[1200px]:hidden";

/**
 * Ticker cell. Always clipped to its own grid column and one line high: long CMS messages
 * must never spill over the ship-to / language menus or grow the bar (the fixed header
 * assumes a one-line topbar when it slides the bar away).
 */
export const topbarTicker =
  "grid min-w-0 items-center justify-items-center overflow-hidden max-[1200px]:justify-self-stretch";

export const topbarTickerLine =
  "col-start-1 row-start-1 m-0 w-full max-w-full min-w-0 overflow-hidden text-center text-ellipsis whitespace-nowrap text-caption leading-[1.2] font-normal tracking-[0.08em] text-white capitalize max-[1200px]:text-start max-[1200px]:tracking-[0.04em] max-[600px]:text-center! max-[600px]:text-caption motion-reduce:transform-none!";

/**
 * Ship-to and language in the top bar, on every screen size (the user's decision, 2026-12-11:
 * shoppers look for them here). On phones the bar stays one short line: the message and the
 * two pickers share it (labels hidden, flag + code), and each picker keeps its invisible
 * ~44 px touch area (C86). The phone menu still offers both as well.
 */
export const topbarUtils =
  "flex shrink-0 flex-nowrap items-center justify-self-end gap-[0.55rem] max-[480px]:gap-2";

export const topbarSep = "h-[11px] w-px bg-white/40 max-[360px]:hidden";

export const topbarMenu = "group/menu relative";

// C86: an invisible touch area around the small top-bar switch, about 44 px high, without
// changing how the bar looks.
export const topbarMenuTrigger =
  "relative before:absolute before:-inset-x-2 before:-inset-y-3.5 before:content-[''] inline-flex cursor-pointer items-center gap-[0.28rem] border-0 bg-transparent text-caption! font-normal! tracking-[0.08em] whitespace-nowrap text-white/82 capitalize [font:inherit]! hover:text-white! group-data-[open]/menu:text-white! max-[480px]:gap-[0.3rem] [[lang=ar]]:font-[family-name:'GE_SS',sans-serif] [[lang=ar]]:tracking-[0.04em] [[lang=ar]]:normal-case [&_img]:shadow-[0_0_0_1px_rgba(255,255,255,0.28)]";

export const topbarMenuTriggerBoutique = "text-white!";

export const topbarFlag = "shrink-0 text-base leading-none";

export const topbarFlagImg =
  "block h-3 w-4 shrink-0 rounded-[1px] object-cover shadow-[0_0_0_1px_rgba(36,31,27,0.16)]";

export const topbarFlagOnTrigger = "shadow-[0_0_0_1px_rgba(255,255,255,0.28)]";

/**
 * Phones and tablets: two sides of equal width, so the logo stands in the middle of the screen. It
 * stood in the middle of the room left between two icons and three, 22px off (owner, 2026-12-26).
 * Phones also have two icons on each side (`navToolNotOnPhone`), so the space round the logo is even.
 * No gap on phones: the icons' own 44px boxes keep the distance, and at 320px the logo gives way
 * sideways before anything overlaps.
 */
export const navShell =
  "@container/navshell flex min-h-14 items-center justify-between gap-6 py-2 transition-[padding,min-height,gap] duration-[0.45s] ease-[cubic-bezier(0.22,1,0.36,1)] max-[1200px]:grid max-[1200px]:min-h-14 max-[1200px]:grid-cols-[1fr_minmax(0,auto)_1fr] max-[767px]:gap-0 max-[1200px]:items-center max-[1200px]:overflow-visible max-[1200px]:py-[0.6rem]";

export const navShellMinimal =
  "min-[1201px]:grid min-[1201px]:min-h-[92px] min-[1201px]:grid-cols-[1fr_auto_1fr] min-[1201px]:items-center";

export const navStart =
  "max-[1200px]:col-start-1 max-[1200px]:flex max-[1200px]:items-center max-[1200px]:justify-self-start min-[1201px]:hidden";

/*
 * The header's icon buttons and logo are sized in px, not rem (UAE-G873): with the phone's text set
 * to 200% they doubled and pushed the bag off the screen. Text still grows; 44px stays the tap size.
 */
export const navToggle =
  "hidden max-[1200px]:inline-grid max-[1200px]:size-[44px] max-[1200px]:cursor-pointer max-[1200px]:place-content-center max-[1200px]:gap-[5px] max-[1200px]:justify-self-start max-[1200px]:border-0 max-[1200px]:bg-transparent max-[1200px]:[&>span:not(.sr-only)]:block max-[1200px]:[&>span:not(.sr-only)]:h-0.5 max-[1200px]:[&>span:not(.sr-only)]:w-[22px] max-[1200px]:[&>span:not(.sr-only)]:bg-[#241f1b] max-[1200px]:[&>span:not(.sr-only)]:transition-[transform,opacity] max-[1200px]:[&>span:not(.sr-only)]:duration-300 aria-expanded:max-[1200px]:[&>span:nth-child(1)]:translate-y-[7px] aria-expanded:max-[1200px]:[&>span:nth-child(1)]:rotate-45 aria-expanded:max-[1200px]:[&>span:nth-child(2)]:opacity-0 aria-expanded:max-[1200px]:[&>span:nth-child(3)]:-translate-y-[7px] aria-expanded:max-[1200px]:[&>span:nth-child(3)]:-rotate-45";

export const iconBtn =
  "relative grid size-[44px] cursor-pointer place-items-center rounded-full border-0 bg-transparent text-[#241f1b]! transition-[color,background] duration-300 hover:bg-[#ece0c9] hover:text-copper!";

export const navStartSearch = "hidden max-[1200px]:inline-grid";

/**
 * On phones the logo is 42px tall (owner, 2026-12-26: "we have a lot of empty space in the header";
 * it was 32px). The icons beside it are 44px, so the header stays as tall as it was.
 */
export const brandLink =
  "me-auto inline-flex min-w-0 items-center justify-self-start overflow-visible bg-transparent no-underline max-[1200px]:col-start-2 max-[1200px]:m-0 max-[1200px]:justify-self-center [&_img]:block [&_img]:h-auto [&_img]:max-h-[40px] [&_img]:w-auto [&_img]:max-w-[min(160px,100%)] [&_img]:bg-transparent [&_img]:object-contain max-[767px]:[&_img]:max-h-[42px] max-[767px]:[&_img]:max-w-[min(120px,40vw)] max-[1200px]:[&_img]:max-h-[32px] max-[1200px]:[&_img]:max-w-[min(128px,42vw)]";

/**
 * Centred logo (the "minimal" header). Desktop: up to 72px tall (owner, 2026-12-18: "increase the
 * size of logo a bit in a way that header size remains the same"; it was 58px). The logo row is
 * 92px with 8px padding, so 72px fits without the header growing.
 */
export const brandLinkMinimal =
  "min-[1201px]:col-start-2 min-[1201px]:m-0 min-[1201px]:justify-self-center min-[1201px]:[&_img]:max-h-[72px]";

export const brandWordmark =
  "w-auto items-baseline font-['Cormorant_Garamond',Georgia,serif] text-[clamp(1.45rem,2.4vw,1.9rem)]! leading-none font-semibold! tracking-[0.34em]! text-[#4c1d0d]! uppercase whitespace-nowrap pl-[0.34em]";

export const navActions =
  "pointer-events-auto relative z-[5] ms-auto flex w-max shrink-0 items-center justify-start gap-0 max-[1200px]:col-start-3 max-[1200px]:ms-auto max-[1200px]:w-max max-[1200px]:justify-self-end";

export const navActionsBoutique =
  "min-[1201px]:col-start-3 min-[1201px]:ms-0 min-[1201px]:flex min-[1201px]:items-stretch min-[1201px]:justify-self-end min-[1201px]:gap-[0.35rem] min-[1201px]:overflow-visible";

export const navUtils =
  "flex shrink-0 items-center gap-0 [&_[data-icon-btn]]:m-0 [&_[data-icon-btn]]:p-0";

export const navUtilsSearch = "max-[1200px]:hidden";

/** The bag's item count pill. Placed by bagCountInButton or bagCountOnTool (never both). */
export const bagCount =
  "absolute grid h-4 min-w-4 place-items-center rounded-full bg-copper px-1 text-caption font-semibold text-white";

/** On the icon button's top-end corner. */
export const bagCountInButton = "top-1 inset-e-1";

/**
 * On the top-end corner of the bag icon (desktop and phone header). It had both inset-e-1 and
 * end-[-8px], the same property twice, so it sat centred over the icon's handle (QA-34).
 */
export const bagCountOnTool = "top-[-7px] inset-e-[-8px] leading-none";

export const navTool =
  "inline-flex min-w-[58px] cursor-pointer flex-col items-center justify-center gap-[0.22rem] overflow-visible border-0 bg-transparent px-[0.4rem] py-[0.15rem] text-micro! leading-none font-normal! tracking-[0.08em] text-[#241f1b]! capitalize no-underline [font-family:inherit]! max-[1200px]:min-w-0 max-[1200px]:gap-0 max-[1200px]:px-[5px] max-[767px]:min-h-[44px] max-[767px]:min-w-[44px] [&_svg]:block [&_svg]:size-[22px] [&_svg]:text-[#241f1b]";

/**
 * Account and wishlist step out of the header when it has no room (UAE-G873: at 200% text the bag was
 * pushed off the screen); both stay in the menu. The width is in rem, so it follows the text size: a
 * 320px phone at normal size keeps its wishlist.
 */
export const navToolOptional = "@max-[17rem]/navshell:hidden";

/** The account on phones: the first line of the menu, not a third icon beside the logo (owner, 2026-12-26). */
export const navToolNotOnPhone = "max-[767px]:hidden";

export const navToolLabel =
  "text-micro leading-none font-normal tracking-[0.08em] capitalize max-[1200px]:hidden";

export const navToolIcon =
  "relative inline-flex size-6 items-center justify-center overflow-visible";

export const navToolSep =
  "mx-[0.35rem] my-[0.45rem] w-px self-stretch bg-[#d9ccb4] max-[1200px]:hidden";

export const navSearch = "relative min-[1201px]:z-[320] max-[1200px]:hidden";

export const navSearchMinimal =
  "min-[1201px]:col-start-1 min-[1201px]:justify-self-start";

export const navSearchField =
  "inline-flex min-h-[42px] w-[min(42vw,420px)] cursor-text items-center gap-[0.55rem] overflow-visible rounded-full border border-[#d4c7b2] bg-white px-[1.05rem] py-[0.35rem] text-micro text-[#6f6152] origin-left [transform:translateZ(0)_scale(1)] [backface-visibility:hidden] transition-transform duration-[0.45s] ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-copper hover:text-[#241f1b] focus-within:border-copper focus-within:text-[#241f1b] motion-reduce:transform-none motion-reduce:transition-none [&_input]:min-h-[1.4em] [&_input]:min-w-0 [&_input]:flex-1 [&_input]:appearance-none [&_input]:border-0 [&_input]:bg-transparent [&_input]:p-0 [&_input]:text-micro [&_input]:leading-[1.4] [&_input]:text-inherit [&_input]:shadow-none [&_input]:outline-none [&_input]:[font:inherit] [&_input]:focus:border-0 [&_input]:focus:shadow-none [&_input]:placeholder:text-[#9a8d7c] [&_svg]:shrink-0 [&_svg]:text-[#241f1b]";

/**
 * The "Shop by" chip row under the header, phones and tablets (NavbarShopBy, QA-62). One line that
 * scrolls sideways; each chip has a 44px tap height; the row fades at its end edge (mirrored in
 * Arabic) to show there is more.
 */
export const shopByRow =
  "relative border-t border-[var(--line)] min-[1201px]:hidden after:pointer-events-none after:absolute after:inset-y-0 after:end-0 after:w-8 after:bg-[linear-gradient(to_left,var(--cream)_15%,transparent)] after:content-[''] rtl:after:bg-[linear-gradient(to_right,var(--cream)_15%,transparent)]";
export const shopByList =
  "m-0 flex list-none gap-2 overflow-x-auto overscroll-x-contain px-[var(--chrome-edge,1rem)] py-0 pe-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";
/**
 * A Shop-by pill: white on the cream row, no border (QA-75, the owner: "remove the borders").
 * Hover: a light tint. Current page: copper text on a light copper tint. Keyboard focus keeps a ring.
 */
export const shopByChip =
  "inline-flex min-h-11 items-center rounded-full text-[var(--ink)] no-underline outline-none [&>span]:inline-flex [&>span]:h-8 [&>span]:items-center [&>span]:rounded-full [&>span]:bg-white [&>span]:px-3.5 [&>span]:text-caption [&>span]:font-medium [&>span]:tracking-[0.04em] [&>span]:whitespace-nowrap [&>span]:capitalize [&>span]:transition-colors hover:[&>span]:bg-[var(--cream-2)] aria-[current=page]:[&>span]:bg-[color-mix(in_oklab,var(--copper)_12%,white)] aria-[current=page]:[&>span]:text-copper focus-visible:[&>span]:ring-2 focus-visible:[&>span]:ring-copper";

export const primaryNav =
  "relative block border-t border-[#ecdfc9] max-[1200px]:hidden min-[1201px]:pt-[0.35rem]";

/**
 * Desktop menu row. Its items come from the CMS, so their number and length vary: the row wraps
 * onto a second line instead of running past the edge (2026-12-11, Azure dev: Swiss Arabian's 10
 * items pushed "Home Fragrances" off the right edge at 1440px). The row may be wider than the page
 * The row is the header's own content box (pageContainer, 1200px), so the menu starts under the
 * search field and ends under Cart (owner, 2026-12-18: "things going out of view, search ended
 * early, but menu items going further": a wider 85rem row let the menu run past both). The items
 * spread edge to edge inside it with at least 16px between them (about 21px for Swiss Arabian at
 * 11px; it was 43px across the wider row at 12px); wrapping is only the fallback.
 *
 * The header's small words (Account / Wishlist / Cart, the search field) are 10px (text-micro) and
 * the menu items 11px (text-menu), the owner's choices on 2026-12-18 ("make it 2 points smaller",
 * then "increase the menu font size by 1px"): exceptions to the 12px floor of the type scale,
 * allowed in this file by the type-scale guard. Desktop only: phones and tablets
 * show icons, and the phone menu keeps its own size.
 * The items' gap and letter spacing are what lets the UAE's eleven stay on one line in the 1200px
 * container; a longer menu still wraps rather than running off the page.
 */
export const primaryNavList =
  `${pageContainer} m-0 flex list-none flex-wrap items-center justify-between gap-x-2 gap-y-0 py-0`;

export const primaryNavLink =
  "inline-block py-[0.85rem] font-[family-name:var(--font-sans)] text-menu! font-medium! tracking-[0.05em] whitespace-nowrap text-[#241f1b] capitalize no-underline transition-colors duration-300 hover:text-copper aria-[current=page]:text-copper group-data-[open]/nav:text-copper";

export const primaryNavLinkAccent = "text-copper";

export const primaryNavItem = "group/nav flex items-center";

export const primaryNavCaret =
  "inline-flex w-[18px] pointer-coarse:w-9 cursor-pointer items-center justify-center self-stretch border-0 bg-transparent text-copper transition-opacity duration-300 hover:opacity-60 [&_svg]:size-3 [&_svg]:transition-transform [&_svg]:duration-300 group-data-[open]/nav:[&_svg]:rotate-180";

export const mega =
  "absolute inset-x-0 top-full z-[300] origin-top border-b border-[#e2d6c0] bg-[#faf6ee] shadow-[0_24px_48px_-12px_rgba(36,26,21,0.18),0_4px_16px_rgba(36,26,21,0.06)] will-change-[transform,opacity] before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-[linear-gradient(90deg,transparent,#8c4435_25%,#b97a5f_50%,#8c4435_75%,transparent)] before:opacity-70 before:content-['']";

export const megaInner =
  "mx-auto grid max-w-[var(--chrome-content-max,1200px)] grid-cols-[minmax(0,max-content)_minmax(320px,1fr)] items-start gap-[clamp(2.5rem,5vw,4.5rem)] px-[var(--chrome-edge,1rem)] py-10 min-[1200px]:px-0";

export const megaCols = "flex flex-wrap gap-x-[clamp(2rem,4vw,4.5rem)] gap-y-8";

export const megaHeading =
  "m-0 mb-[0.9rem] border-b border-[#ecdfc9] pb-[0.6rem] text-caption font-semibold tracking-[0.14em] text-copper capitalize";

export const megaList =
  "m-0 list-none p-0 [&_a]:flex [&_a]:items-center [&_a]:gap-[0.4rem] [&_a]:py-[0.42rem] [&_a]:text-body-sm [&_a]:whitespace-nowrap [&_a]:text-[#5b5148] [&_a]:no-underline [&_a]:transition-[color,transform] [&_a]:duration-200 [&_a]:hover:translate-x-[3px] [&_a]:hover:text-copper";

/**
 * One tile size in every menu (C62): tiles keep a fixed width, and a menu whose link columns leave
 * less room shows fewer tiles (one row, never a half-filled second row) instead of shrinking them.
 * 9.5rem tiles, 1.25rem gaps: 2 tiles need 20.25rem, 3 need 31rem, 4 need 41.75rem.
 */
export const megaProducts =
  "@container grid w-full grid-cols-[repeat(auto-fit,9.5rem)] content-start items-start justify-end gap-x-5 gap-y-0 self-stretch m-0 list-none p-0 @max-[31rem]:[&>*:nth-child(3)]:hidden @max-[41.75rem]:[&>*:nth-child(4)]:hidden [&>*:nth-child(n+5)]:hidden";

/** A loading tile. */
export const megaProd = "flex min-w-0 flex-col";

/**
 * A menu's product tile (MenuProductCard). Photo, scent, name and price each share their row's height
 * with the tiles beside them, so a name that wraps never pushes one price below its neighbours', and
 * no empty line is kept when none wraps.
 */
export const menuProd = "row-span-4 grid min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-subgrid";

export const menuProdLink =
  "group/prod row-span-4 grid min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-subgrid content-start text-inherit no-underline";

export const menuProdMedia =
  `${productTile} ` +
  "mb-3 aspect-[4/5] [&_img]:transition-transform [&_img]:duration-[350ms] [&_img]:ease-linear group-hover/prod:[&_img]:-translate-y-1";

export const megaProdMediaLoading =
  `mb-3 flex aspect-[4/5] items-center justify-center overflow-hidden ${photoCorner} loading-shape p-[14%]`;

export const megaSkel =
  "mt-[0.45rem] block h-[0.7rem] w-[55%] rounded loading-shape";

export const megaSkelName = "h-[0.85rem] w-3/4";

export const megaPromo =
  "ms-auto w-full max-w-[420px] rounded bg-[#f3e9d6] p-6";

export const megaPromoMedia =
  "aspect-[3/2] overflow-hidden rounded-[2px] bg-[#fffdf9] [&_img]:size-full [&_img]:object-contain";

export const megaPromoMediaCover =
  "[&_img]:object-cover [&_img]:object-[center_30%]";

export const megaPromoCopy =
  "my-[0.9rem] mb-4 max-w-measure-34 text-body-sm leading-[1.55] text-[#5b5148]";

export const pill =
  "inline-flex cursor-pointer items-center justify-center gap-2 min-h-11 rounded-full px-[1.4rem] py-[0.7rem] font-[family-name:var(--font-sans)] text-caption! font-medium! tracking-[0.08em] capitalize no-underline transition-[background,border-color,color] duration-300";

export const pillSolid = `${pill} border border-copper bg-copper text-white! hover:border-copper-deep hover:bg-copper-deep hover:text-white!`;

export const pillOutline = `${pill} border border-copper bg-transparent text-copper! hover:bg-copper hover:text-white!`;

export const pillTranslucent = `${pill} border border-white/55 bg-white/16 text-white! backdrop-blur-[4px] hover:border-white hover:bg-white hover:text-[var(--ink,#241f1b)]!`;

export const megaPromoCta = pillSolid;

/** The phone menu's panel inside its side sheet (UAE-G843): full height, scrolls on its own. */
/**
 * The phone menu (the owner, 2026-12-11: "see this sidebar organization, how clean it looks"):
 * small bold capitals with space instead of a line under every row; a category opens its own panel
 * (back arrow, title, "Shop all", then its groups) instead of growing the list; account and help
 * in a quiet block at the end. Every row keeps a 44px tap height.
 */
export const mobileNavFrame = "relative h-full w-[min(86vw,380px)] overflow-hidden bg-[var(--cream)] shadow-[0_0_40px_rgba(0,0,0,0.18)]";

/**
 * The menu and a category's panel side by side, moved together in one transform (the owner: "the
 * movement of menu sidebar is jerky"): the panel never snaps in mid-slide, and going back slides
 * out too. Focus moves only when the slide ends, without scrolling (see NavbarMobile).
 */
export const mobileNavTrack =
  "flex h-full w-[200%] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none data-[panel=open]:-translate-x-1/2 rtl:data-[panel=open]:translate-x-1/2";

export const mobileNavPane = "h-full w-1/2 shrink-0";

/**
 * The menu panes scroll without a visible scrollbar (owner, 2026-12-18: "this scrollbar looks very
 * bad"); phones already hide it, desktop browsers in a narrow window and tablets did not. Same
 * rule as the search results list.
 */
const mobileNavScroll = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

export const mobileNav =
  `${mobileNavScroll} flex h-full flex-col overflow-y-auto overscroll-contain bg-[var(--cream)] px-[clamp(1.25rem,4vw,2rem)] pt-[max(0.5rem,env(safe-area-inset-top,0px))] pb-[max(1.5rem,env(safe-area-inset-bottom,0px))]`;

export const mobileNavHead =
  "sticky top-0 z-[1] -mx-[clamp(1.25rem,4vw,2rem)] mb-2 flex min-h-16 shrink-0 items-center gap-2 bg-[var(--cream)] px-[clamp(1.25rem,4vw,2rem)]";

/** The site's round close button: a light ring on the surface, the cross in the text colour (the sheets' close). */
export const roundCloseButton =
  "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-solid border-[var(--brand-line)] bg-[var(--brand-surface)] p-0 text-[var(--brand-ink)] hover:bg-[color-mix(in_srgb,var(--brand-ink)_8%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper";

export const mobileNavClose = roundCloseButton;

export const mobileNavList = "m-0 flex list-none flex-col p-0 pb-4";

export const mobileNavLink =
  "flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 border-0 bg-transparent py-1 text-start font-[family-name:var(--font-sans)] text-label! font-semibold tracking-[0.1em] text-[var(--ink)]! capitalize no-underline hover:text-copper! [&_svg]:size-3.5 [&_svg]:shrink-0 rtl:[&_svg]:-scale-x-100";

/**
 * The small picture beside a name in the phone menu (owner, 2026-12-29): a 44px tile; the links keep 4px of air
 * above and below it. Catalogue photos leave a wide white edge, so the photo is a little larger than its tile.
 */
export const mobileNavPicture =
  `${productTile} size-11 shrink-0 [&_img]:scale-[1.15]`;

/** The % sign of "Sale", on the same light tile as the bottles. */
export const mobileNavPicturePercent =
  "grid size-full place-items-center text-body-lg leading-none font-semibold tracking-normal text-copper";

/** Keeps a name without a picture in line with the names that have one. */
export const mobileNavPictureSpace = "w-11 shrink-0";

export const mobileNavNamed = "flex min-w-0 items-center gap-3";

/** A category's own panel (the second pane of mobileNavTrack). */
export const mobileNavPanel =
  `${mobileNavScroll} flex h-full flex-col overflow-y-auto overscroll-contain bg-[var(--cream)] px-[clamp(1.25rem,4vw,2rem)] pb-[max(1.5rem,env(safe-area-inset-bottom,0px))]`;

/** The search field at the top of the menu, on one line with the close button (owner, 2026-12-17): opens the search screen. */
export const mobileNavSearch =
  "flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-full border border-[var(--line)] bg-white px-4 text-start text-body-sm text-[var(--ink-2)] [&_svg]:size-4 [&_svg]:shrink-0";

/** Log in · Create account, or Hello, name · My orders. */
export const mobileNavAccount =
  "mb-2 flex min-h-11 flex-wrap items-center gap-x-2 text-body-sm text-[var(--ink)] [&_a]:font-semibold [&_a]:text-[var(--ink)] [&_a]:underline [&_a]:decoration-[var(--line)] [&_a]:underline-offset-4 hover:[&_a]:text-copper";

/** A quiet label over a group of the menu ("Discover"). */
export const mobileNavGroupLabel = "mt-5 mb-1 text-caption text-[var(--ink-2)]";

/** The category's best sellers at the end of its panel (the desktop mega panel shows the same). */
export const mobileNavFeatured =
  "mt-6 border-t border-[var(--line)] pt-5 [&_h4]:m-0 [&_h4]:mb-3 [&_h4]:text-caption [&_h4]:font-semibold [&_h4]:tracking-[0.1em] [&_h4]:capitalize";
export const mobileNavFeaturedList = "m-0 grid list-none grid-cols-2 gap-x-3 gap-y-0 p-0";

export const mobileNavPanelHead =
  "sticky top-0 z-[1] -mx-[clamp(1.25rem,4vw,2rem)] mb-1 grid min-h-14 grid-cols-[2.75rem_1fr_2.75rem] items-center border-b border-[var(--line)] bg-[var(--cream)] px-[clamp(0.5rem,2vw,1rem)] pt-[env(safe-area-inset-top,0px)] [&_h3]:m-0 [&_h3]:text-center [&_h3]:text-label [&_h3]:font-semibold [&_h3]:tracking-[0.1em] [&_h3]:capitalize";

export const mobileNavSub =
  "m-0 list-none p-0 [&_a]:flex [&_a]:min-h-11 [&_a]:items-center [&_a]:py-1 [&_a]:font-[family-name:var(--font-sans)] [&_a]:text-body [&_a]:text-[var(--ink)] [&_a]:no-underline [&_a]:hover:text-copper";

/** A group heading in a category panel ("Type", "Collections"), with space and a line above it. */
export const mobileNavSubLabel =
  "mt-3 border-t border-[var(--line)] pt-5 pb-1 text-caption font-semibold tracking-[0.1em] text-[var(--ink)] capitalize first:mt-0 first:border-t-0 first:pt-1 [&_a]:min-h-0! [&_a]:py-0! [&_a]:text-caption! [&_a]:font-[inherit]! [&_a]:text-inherit! [&_a]:hover:text-copper!";

export const navSearchDrop =
  "absolute top-[calc(100%+14px)] start-0 w-[min(92vw,520px)] border border-[#e4d8c6] bg-white text-start shadow-[0_18px_40px_rgba(44,36,29,0.1)] before:absolute before:top-[-7px] before:start-[22px] before:size-3 before:rotate-45 before:border-t before:border-l before:border-[#e4d8c6] before:bg-white before:content-['']";

/**
 * The panel's own scroll: results and "New in" can be taller than the screen under the sticky header,
 * and the page cannot scroll them into view (Azure dev, 2026-12-24: page at its end, panel cut off).
 * Its height is the room left below the panel (NavbarSearchDropdown sets max-height); scrolling it
 * never scrolls the page behind. The arrow above the panel stays outside the scrolled box.
 */
export const navSearchDropScroll = "overflow-y-auto overscroll-contain pb-5 [scrollbar-width:thin]";

export const navSearchDropBlock = "px-5 pt-[1.1rem]";

export const navSearchDropKicker =
  "m-0 mb-2 text-caption font-semibold tracking-[0.12em] text-[#8a7d70] capitalize";

export const navSearchDropHits =
  "m-0 list-none p-0 [&_li+li]:border-t [&_li+li]:border-[#f0e8da] [&_a]:grid [&_a]:grid-cols-[44px_minmax(0,1fr)_10px] [&_a]:items-center [&_a]:gap-3 [&_a]:py-2 [&_a]:text-caption [&_a]:text-[#241f1b] [&_a]:no-underline";

export const navSearchDropQueries =
  "m-0 list-none p-0 [&_li+li]:border-t [&_li+li]:border-[#f0e8da] [&_a]:flex [&_a]:w-full [&_a]:items-center [&_a]:justify-between [&_a]:gap-3 [&_a]:bg-transparent [&_a]:py-[0.55rem] [&_a]:text-start [&_a]:text-caption [&_a]:text-[#241f1b] [&_a]:no-underline [&_button]:flex [&_button]:w-full [&_button]:cursor-pointer [&_button]:items-center [&_button]:justify-between [&_button]:gap-3 [&_button]:border-0 [&_button]:bg-transparent [&_button]:py-[0.55rem] [&_button]:text-start [&_button]:text-caption! [&_button]:text-[#241f1b]! [&_button]:[font:inherit]! [&_a]:hover:text-copper [&_button]:hover:text-copper!";

export const navSearchDropThumb =
  `block size-11 overflow-hidden ${photoCorner} bg-white [&_img]:block [&_img]:size-full [&_img]:object-contain`;

export const navSearchDropName = "line-clamp-2 leading-[1.35]";

/** The bottle's type and size under a result's name ("EDP - 75ML"): two sizes of one name are told apart. */
export const navSearchDropMeta = "mt-0.5 block text-label leading-[1.3] text-[var(--ink-2)]";

/** One small label over a group of named places ("Scent families", "Collections", "Notes"). */
export const navSearchDropGroupLabel = "m-0 text-label font-medium text-[var(--ink-2)]";

/** The live search's one "Shop by" row: a small label and chips with the name only (owner 2026-12-31). */
export const navSearchDropShopBy = "flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-3";
export const navSearchDropChips = "m-0 flex list-none flex-wrap gap-1.5 p-0";
export const navSearchDropChip =
  "inline-flex min-h-8 items-center rounded-full border border-[var(--line)] bg-white px-3 text-label font-medium text-[var(--ink)] no-underline hover:border-copper hover:text-copper";
export const navSearchDropChipActive = "border-copper! text-copper!";

/** The row the arrow keys picked. */
export const navSearchDropActive = "text-copper! bg-[var(--cream-2)]";

export const navSearchDropEmpty =
  "mt-[0.15rem] mb-[0.35rem] text-caption leading-[1.4] text-[#8a7d70]";

export const navSearchDropAll =
  "mt-[0.35rem] inline-block w-auto cursor-pointer border-0 bg-transparent p-0 text-caption! font-semibold! tracking-[0.1em] text-copper! underline! underline-offset-[3px] capitalize [font-family:inherit]!";

export const navSearchDropNewHead =
  "flex items-baseline justify-between gap-4 [&_a]:text-caption [&_a]:font-semibold [&_a]:tracking-[0.1em] [&_a]:text-copper [&_a]:underline [&_a]:underline-offset-[3px] [&_a]:capitalize";

export const navSearchDropCards =
  "m-0 mt-3 grid list-none grid-cols-4 gap-[0.65rem] p-0 [&_a]:flex [&_a]:flex-col [&_a]:gap-[0.45rem] [&_a]:text-[#241f1b] [&_a]:no-underline [&_img]:block [&_img]:aspect-[4/5] [&_img]:w-full [&_img]:object-contain [&_span]:text-caption [&_span]:leading-[1.3]";

export const siteFooter =
  "border-t border-[rgb(165_134_79/0.3)] bg-copper px-0 pt-9 pb-5 font-[family-name:var(--font-sans)] text-body leading-[1.5] text-white/88 max-[1023px]:pt-8 max-[1023px]:pb-4 max-[767px]:pt-7 max-[767px]:pb-3 min-[1024px]:[&>[data-floating-space]]:h-[calc(var(--sa-bottom-bar,0px)+var(--sa-campaign-bar,0px)+var(--sa-bottom-card,0px))]! [&_a]:text-white/82 [&_a]:no-underline [&_a]:hover:text-white [&_h1]:m-0 [&_h2]:m-0 [&_h3]:m-0 [&_p]:m-0 [&_h1]:text-[length:inherit] [&_h2]:text-[length:inherit] [&_h2]:leading-[1.15] [&_h2]:font-[inherit]";

/**
 * The logo on the footer's leading side, beside the centred newsletter; above it below 1024px, in a
 * column that never outgrows the screen (the email box made every page wider than a small phone).
 */
export const footerTop =
  "grid grid-cols-[minmax(0,1fr)] items-start gap-y-5 min-[1024px]:grid-cols-[1fr_minmax(0,28rem)_1fr]";

export const footerLogo =
  "inline-flex w-fit justify-self-start [&_img]:h-auto [&_img]:w-[clamp(8.5rem,13vw,11.5rem)]";

export const footerNewsletter =
  "mb-[clamp(1.75rem,3vw,2.5rem)] flex flex-col items-center gap-5 text-center";

export const footerNewsletterTitle =
  "m-0 text-caption font-medium text-white capitalize";

export const footerNewsletterRow =
  "flex w-[min(100%,26rem)] items-end justify-center gap-2 max-[767px]:w-full";

export const footerNewsletterInput =
  "h-10 min-w-0 flex-[1_1_auto] border-0 border-b border-white/72 bg-transparent px-0 pt-0 pb-[0.35rem] text-body-sm leading-[1.2] text-white [font:inherit] outline-none placeholder:text-white/70 focus:border-b-white";

export const footerNewsletterSubmit =
  "h-8 min-h-8 shrink-0 cursor-pointer rounded-full border-0 bg-white px-[0.85rem] py-0 text-caption! leading-none font-medium! text-[var(--ink,#241f1b)]! shadow-none [font:inherit]! hover:bg-white hover:text-[var(--ink,#241f1b)]!";

export const footerCols =
  "grid grid-cols-4 items-start gap-x-10 gap-y-6 max-[1023px]:grid-cols-2 max-[1023px]:gap-x-6 max-[1023px]:gap-y-5 max-[767px]:grid-cols-1 max-[767px]:gap-0 [&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0";

export const footerColTitle =
  "mb-[0.6rem] text-label font-medium text-white max-[1023px]:text-label";

export const footerColTitleCaps = "capitalize";

/** A group of footer links that folds on phones (FooterSection), closed at first; no lines between (owner, 2026-12-31). */
export const footerFold = "min-w-0";

export const footerFoldButton =
  "flex min-h-13 w-full cursor-pointer items-center justify-between gap-4 border-0 bg-transparent p-0 text-start text-label font-medium text-white capitalize min-[768px]:hidden";

export const footerFoldSign =
  "size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none";

export const footerFoldBodyOpen =
  "max-[767px]:grid max-[767px]:grid-rows-[1fr] max-[767px]:pb-3 max-[767px]:transition-[grid-template-rows,padding,visibility] max-[767px]:duration-200 motion-reduce:transition-none";

export const footerFoldBody =
  // Without scripts nothing could open them: shown.
  "max-[767px]:noscript:visible max-[767px]:noscript:grid-rows-[1fr] max-[767px]:invisible max-[767px]:grid max-[767px]:grid-rows-[0fr] max-[767px]:transition-[grid-template-rows,padding,visibility] max-[767px]:duration-200 motion-reduce:transition-none";

export const footerColLinks =
  "[&_a]:inline-block [&_a]:py-[0.2rem] [&_a]:text-body-sm [&_a]:text-white/82 [&_a]:no-underline [&_a]:hover:text-white [&_a]:hover:no-underline max-[1023px]:[&_a]:py-[0.22rem] max-[1023px]:[&_a]:text-label max-[1023px]:[&_a]:leading-[1.35] max-[767px]:[&_a]:text-caption max-[767px]:[&_a]:inline-flex max-[767px]:[&_a]:min-h-11 max-[767px]:[&_a]:items-center max-[767px]:[&_a]:py-0";

export const footerSocial =
  "m-0 flex list-none flex-wrap items-center gap-[0.65rem] p-0";

export const socialLink =
  "inline-flex size-[22px] items-center justify-center rounded-none border-0 bg-transparent p-0 text-white hover:bg-transparent hover:text-[var(--beige,#e8d8bb)] [&_svg]:size-[18px]";

export const footerLegal =
  "mt-[clamp(1.5rem,2.5vw,2rem)] flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-center text-caption text-white/78 max-[1023px]:mt-7 max-[767px]:mt-6 max-[767px]:flex-col max-[767px]:gap-3";

export const footerPayments =
  "m-0 flex list-none flex-wrap items-center justify-center gap-[0.45rem] p-0";

/** Desktop layouts for /lp navbar variants. Live storefront uses minimal, which is on the shell itself. */
const navbarLayouts = [
  "min-[1201px]:[&[data-navbar=logo-center]_[data-nav-shell],&[data-navbar=underline]_[data-nav-shell],&[data-navbar=split]_[data-nav-shell]]:grid",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-nav-shell],&[data-navbar=underline]_[data-nav-shell],&[data-navbar=split]_[data-nav-shell]]:grid-cols-[1fr_auto_1fr]",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-nav-shell],&[data-navbar=underline]_[data-nav-shell],&[data-navbar=split]_[data-nav-shell]]:items-center",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-nav-shell],&[data-navbar=underline]_[data-nav-shell],&[data-navbar=split]_[data-nav-shell]]:min-h-[72px]",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-nav-start],&[data-navbar=underline]_[data-nav-start],&[data-navbar=split]_[data-nav-start],&[data-navbar=inline]_[data-nav-start],&[data-navbar=inline-locale]_[data-nav-start]]:hidden",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-topbar-inner]]:grid-cols-1",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-topbar-inner]]:justify-items-center",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-nav-search],&[data-navbar=underline]_[data-nav-search]]:col-start-1",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-nav-search],&[data-navbar=underline]_[data-nav-search]]:justify-self-start",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-nav-search],&[data-navbar=underline]_[data-nav-search],&[data-navbar=split]_[data-nav-search]]:z-[320]",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-search-field],&[data-navbar=underline]_[data-search-field]]:w-[168px]",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-search-field],&[data-navbar=underline]_[data-search-field]]:min-h-[34px]",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-search-field],&[data-navbar=underline]_[data-search-field]]:gap-[0.45rem]",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-search-field],&[data-navbar=underline]_[data-search-field],&[data-navbar=split]_[data-search-field]]:rounded-none",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-search-field],&[data-navbar=underline]_[data-search-field],&[data-navbar=split]_[data-search-field]]:border-0",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-search-field],&[data-navbar=underline]_[data-search-field],&[data-navbar=split]_[data-search-field]]:border-b",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-search-field],&[data-navbar=underline]_[data-search-field],&[data-navbar=split]_[data-search-field]]:border-b-[#c4b49a]",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-search-field],&[data-navbar=underline]_[data-search-field],&[data-navbar=split]_[data-search-field]]:bg-transparent",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-search-field],&[data-navbar=underline]_[data-search-field]]:px-0",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-search-field],&[data-navbar=underline]_[data-search-field]]:pt-[0.2rem]",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-search-field],&[data-navbar=underline]_[data-search-field]]:pb-[0.35rem]",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-search-field]:hover,&[data-navbar=logo-center]_[data-search-field]:focus-within,&[data-navbar=underline]_[data-search-field]:hover,&[data-navbar=underline]_[data-search-field]:focus-within,&[data-navbar=split]_[data-search-field]:hover,&[data-navbar=split]_[data-search-field]:focus-within]:border-b-copper",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-search-field]:hover,&[data-navbar=underline]_[data-search-field]:hover,&[data-navbar=split]_[data-search-field]:hover]:text-[#241f1b]",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-brand],&[data-navbar=underline]_[data-brand]]:col-start-2",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-brand],&[data-navbar=underline]_[data-brand]]:m-0",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-brand],&[data-navbar=underline]_[data-brand]]:justify-self-center",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-brand-crop]]:h-[50px]",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-brand-crop]_img]:h-[59px]",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-brand-crop]_img]:max-h-none",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-brand-crop]_img]:max-w-[220px]",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-nav-actions],&[data-navbar=underline]_[data-nav-actions],&[data-navbar=split]_[data-nav-actions]]:col-start-3",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-nav-actions],&[data-navbar=underline]_[data-nav-actions],&[data-navbar=split]_[data-nav-actions]]:ms-0",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-nav-actions],&[data-navbar=underline]_[data-nav-actions],&[data-navbar=split]_[data-nav-actions]]:justify-self-end",
  "min-[1201px]:[&[data-navbar=logo-center]_[data-nav-utils-search],&[data-navbar=underline]_[data-nav-utils-search],&[data-navbar=split]_[data-nav-utils-search]]:hidden",
  "min-[1201px]:[&[data-navbar=split]_[data-brand]]:col-start-1",
  "min-[1201px]:[&[data-navbar=split]_[data-brand]]:m-0",
  "min-[1201px]:[&[data-navbar=split]_[data-brand]]:justify-self-start",
  "min-[1201px]:[&[data-navbar=split]_[data-brand-crop]]:h-[54px]",
  "min-[1201px]:[&[data-navbar=split]_[data-brand-crop]]:overflow-hidden",
  "min-[1201px]:[&[data-navbar=split]_[data-brand-crop]_img]:h-16",
  "min-[1201px]:[&[data-navbar=split]_[data-brand-crop]_img]:max-h-none",
  "min-[1201px]:[&[data-navbar=split]_[data-brand-crop]_img]:max-w-[230px]",
  "min-[1201px]:[&[data-navbar=split]_[data-brand-crop]_img]:object-contain",
  "min-[1201px]:[&[data-navbar=split]_[data-brand-crop]_img]:object-top",
  "min-[1201px]:[&[data-navbar=split]_[data-nav-search]]:col-start-2",
  "min-[1201px]:[&[data-navbar=split]_[data-nav-search]]:justify-self-center",
  "min-[1201px]:[&[data-navbar=split]_[data-search-field]]:w-[min(56vw,520px)]",
  "min-[1201px]:[&[data-navbar=split]_[data-search-field]]:min-h-10",
  "min-[1201px]:[&[data-navbar=split]_[data-search-field]]:gap-[0.65rem]",
  "min-[1201px]:[&[data-navbar=split]_[data-search-field]]:px-0",
  "min-[1201px]:[&[data-navbar=split]_[data-search-field]]:pt-[0.3rem]",
  "min-[1201px]:[&[data-navbar=split]_[data-search-field]]:pb-[0.4rem]",
  "min-[1201px]:[&[data-navbar=split]_[data-search-field]_svg]:size-5",
  "min-[1201px]:[&[data-navbar=inline]_[data-nav-shell],&[data-navbar=inline-locale]_[data-nav-shell]]:grid",
  "min-[1201px]:[&[data-navbar=inline]_[data-nav-shell],&[data-navbar=inline-locale]_[data-nav-shell]]:grid-cols-[1fr_auto_1fr]",
  "min-[1201px]:[&[data-navbar=inline]_[data-nav-shell],&[data-navbar=inline-locale]_[data-nav-shell]]:items-center",
  "min-[1201px]:[&[data-navbar=inline]_[data-nav-shell],&[data-navbar=inline-locale]_[data-nav-shell]]:gap-x-5",
  "min-[1201px]:[&[data-navbar=inline]_[data-topbar-inner]]:grid-cols-1",
  "min-[1201px]:[&[data-navbar=inline]_[data-topbar-inner]]:justify-items-center",
  "min-[1201px]:[&[data-navbar=inline-locale]_[data-topbar-inner]]:grid-cols-[1fr_auto_1fr]",
  "min-[1201px]:[&[data-navbar=inline]_[data-brand],&[data-navbar=inline-locale]_[data-brand]]:m-0",
  "min-[1201px]:[&[data-navbar=inline]_[data-brand],&[data-navbar=inline-locale]_[data-brand]]:justify-self-start",
  "min-[1201px]:[&[data-navbar=inline]_[data-brand]_img,&[data-navbar=inline-locale]_[data-brand]_img]:max-h-[54px]",
  "min-[1201px]:[&[data-navbar=inline]_[data-brand]_img,&[data-navbar=inline-locale]_[data-brand]_img]:max-w-[200px]",
  "min-[1201px]:[&[data-navbar=inline-locale]_[data-brand-crop]]:h-[46px]",
  "min-[1201px]:[&[data-navbar=inline-locale]_[data-brand-crop]_img]:h-[54px]",
  "min-[1201px]:[&[data-navbar=inline-locale]_[data-brand-crop]_img]:max-h-none",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-nav],&[data-navbar=inline-locale]_[data-primary-nav]]:static",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-nav],&[data-navbar=inline-locale]_[data-primary-nav]]:border-t-0",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-nav],&[data-navbar=inline-locale]_[data-primary-nav]]:justify-self-center",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-nav],&[data-navbar=inline-locale]_[data-primary-nav]]:pt-0",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-list],&[data-navbar=inline-locale]_[data-primary-list]]:justify-center",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-list],&[data-navbar=inline-locale]_[data-primary-list]]:gap-x-[1.05rem]",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-list],&[data-navbar=inline-locale]_[data-primary-list]]:gap-y-[0.2rem]",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-list],&[data-navbar=inline-locale]_[data-primary-list]]:p-0",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-link],&[data-navbar=inline-locale]_[data-primary-link]]:py-[0.35rem]",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-link],&[data-navbar=inline-locale]_[data-primary-link]]:text-caption!",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-link],&[data-navbar=inline-locale]_[data-primary-link]]:tracking-[0.055em]",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-caret],&[data-navbar=inline-locale]_[data-primary-caret]]:size-4",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-caret],&[data-navbar=inline-locale]_[data-primary-caret]]:self-center",
  "min-[1201px]:[&[data-navbar=inline]_[data-primary-caret]_svg,&[data-navbar=inline-locale]_[data-primary-caret]_svg]:size-[9px]",
  "min-[1201px]:[&[data-navbar=inline]_[data-nav-actions],&[data-navbar=inline-locale]_[data-nav-actions]]:ms-0",
  "min-[1201px]:[&[data-navbar=inline]_[data-nav-actions],&[data-navbar=inline-locale]_[data-nav-actions]]:justify-self-end",
  "min-[1201px]:[&[data-navbar=inline]_[data-icon-btn],&[data-navbar=inline-locale]_[data-icon-btn]]:size-10",
  "min-[1201px]:[&[data-navbar=inline]_[data-icon-btn]_svg,&[data-navbar=inline-locale]_[data-icon-btn]_svg]:size-[19px]",
  "min-[1201px]:[&[data-navbar=underline]_[data-primary-nav]]:border-t-[#e2d6c0]",
  "min-[1201px]:[&[data-navbar=underline]_[data-primary-link]]:relative",
  "min-[1201px]:[&[data-navbar=underline]_[data-primary-link]]:after:absolute",
  "min-[1201px]:[&[data-navbar=underline]_[data-primary-link]]:after:inset-x-0",
  "min-[1201px]:[&[data-navbar=underline]_[data-primary-link]]:after:bottom-0",
  "min-[1201px]:[&[data-navbar=underline]_[data-primary-link]]:after:h-0.5",
  "min-[1201px]:[&[data-navbar=underline]_[data-primary-link]]:after:bg-transparent",
  "min-[1201px]:[&[data-navbar=underline]_[data-primary-link]]:after:content-['']",
  "min-[1201px]:[&[data-navbar=underline]_[data-primary-link]:hover]:after:bg-copper",
  "min-[1201px]:[&[data-navbar=underline]_[data-primary-item][data-open]_[data-primary-link]]:after:bg-copper",
].join(" ");

export const siteHeader = `${siteHeaderBase} ${navbarLayouts}`;
