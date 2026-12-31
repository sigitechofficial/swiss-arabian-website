import { stateTitleSize } from "@/styles/shopChrome";

/** Tailwind stand-ins for the catalog filter rail, toolbar, and empty state. */

export const catalogLayout =
  "grid items-start gap-[clamp(2rem,3.5vw,4rem)] grid-cols-[clamp(200px,17vw,250px)_minmax(0,1fr)] max-[860px]:grid-cols-1";

export const catalogMain = "min-w-0";

/*
 * Collection header on phones (UAE C87): the title is plain text on the page, not a large dark
 * box, so the first products show on the first screen. Added to the shared hero styles, which
 * other pages (checkout results) keep as they are.
 */
export const catalogHeadPhone = "max-[767px]:pb-1";

export const catalogHeroPhone =
  "max-[767px]:mt-2 max-[767px]:rounded-none max-[767px]:border-0 max-[767px]:bg-transparent";

/** The collection photo beside the title, as a short strip on phones (UAE-G834). */
export const catalogHeroMediaPhone =
  "max-[767px]:h-[110px] max-[767px]:max-h-none max-[767px]:min-h-0 max-[767px]:rounded-[4px]";

export const catalogHeroPanelPhone =
  "max-[767px]:bg-transparent max-[767px]:px-0 max-[767px]:pt-0 max-[767px]:pb-0 max-[767px]:text-[var(--ink)]";

/** The store banner on phones: edge to edge, full width, natural height (never cropped). */
export const catalogBannerPhone =
  "max-[767px]:-mx-[var(--chrome-edge,1rem)] max-[767px]:mt-2 max-[767px]:rounded-none max-[767px]:border-0";

/*
 * The same, for a banner inside the slideshow: the slideshow itself goes edge to edge on phones
 * (catalogBannerSlideshowPhone). A negative margin on each slide's picture made it wider than its
 * slide, so the next slide showed at the side (dev QA, 2026-12-12).
 */
export const catalogBannerSlidePhone =
  "max-[767px]:mt-2 max-[767px]:rounded-none max-[767px]:border-0";

export const catalogBannerSlideshowPhone = "max-[767px]:-mx-[var(--chrome-edge,1rem)]";

export const catalogEyebrowPhone = "max-[767px]:mb-1 max-[767px]:text-copper";

/**
 * The collection's name: 30px regular on tablets and laptops (owner, 2026-12-29; up to 46px medium before),
 * 20px medium on phones, still above the 20px and 18px section headings. 4px of air above and below.
 */
export const catalogTitlePhone =
  "py-1 text-display-sm! min-[768px]:font-normal! max-[767px]:text-title!";

export const catalogEmPhone = "max-[767px]:text-copper";

/** The description under the title on phones (long ones open with "Read more", CatalogHero). */
export const catalogIntroPhone =
  "max-[767px]:mt-2 max-[767px]:text-label max-[767px]:leading-[1.6] max-[767px]:text-[var(--ink-2)]";

/** Two lines on phones ("Read more" opens the rest), so the first products show (UAE-G834). */
export const catalogIntroClamped = "max-[767px]:line-clamp-2";

/** A link under the banner's description (an offer list: back to every fragrance), on the dark panel. */
export const catalogAction =
  "mt-4 inline-block w-fit text-label font-semibold text-[var(--beige)] underline underline-offset-4 hover:text-[var(--cream)]";

/** The same link on the page's light background (under a wide store banner). */
export const catalogActionOnLight =
  "mt-3 inline-block w-fit text-label font-semibold text-copper underline underline-offset-4";

/** On phones the panel is the page itself (light, start-aligned): the copper link. */
export const catalogActionPhone = "max-[767px]:mt-2 max-[767px]:text-copper";

export const catalogIntroToggle =
  "hidden cursor-pointer border-0 p-0 text-body-sm leading-[1.55] font-semibold text-copper underline underline-offset-2 max-[767px]:inline-block";

/**
 * Closed: at the end of the second line, over the text's own end (owner, 2026-12-26: it took a third
 * line). It fades the words out on the page's colour; 44px to tap.
 */
export const catalogIntroToggleClosed =
  "absolute end-0 bottom-0 bg-[var(--cream)] ps-1.5! before:pointer-events-none before:absolute before:inset-y-0 before:end-full before:w-10 before:bg-linear-to-r before:from-transparent before:to-[var(--cream)] before:content-[''] rtl:before:bg-linear-to-l after:absolute after:-inset-x-2 after:-inset-y-[11px] after:content-['']";

export const catalogIntroToggleOpen = "bg-transparent";

export const filtersRail = (open: boolean) =>
  `sticky top-[calc(var(--site-header-h,9.25rem)+1rem)] self-start pb-6 max-[860px]:fixed max-[860px]:inset-x-0 max-[860px]:top-auto max-[860px]:bottom-0 max-[860px]:z-[200] max-[860px]:m-0 max-[860px]:flex max-[860px]:w-full max-[860px]:max-h-[min(85vh,640px)] max-[860px]:flex-col max-[860px]:overflow-hidden max-[860px]:rounded-t-2xl max-[860px]:border max-[860px]:border-b-0 max-[860px]:border-[var(--line)] max-[860px]:bg-[var(--cream,#faf6ee)] max-[860px]:p-0 max-[860px]:shadow-[0_-16px_48px_rgba(10,6,3,0.28)] max-[860px]:transition-transform ${
    open
      ? "max-[860px]:pointer-events-auto max-[860px]:visible max-[860px]:translate-y-0"
      : "max-[860px]:pointer-events-none max-[860px]:invisible max-[860px]:translate-y-[110%]"
  }`;

export const filtersHead =
  "mb-[var(--sp-3)] flex items-center justify-between gap-3 max-[860px]:relative max-[860px]:z-[1] max-[860px]:m-0 max-[860px]:border-b max-[860px]:border-[var(--line)] max-[860px]:bg-[var(--cream,#faf6ee)] max-[860px]:px-5 max-[860px]:pt-4 max-[860px]:pb-[0.85rem]";

export const filtersTitle = "m-0 font-[family-name:var(--font-display)] text-title-sm font-medium capitalize";

export const filtersClose =
  "hidden size-9 cursor-pointer items-center justify-center rounded-full border border-[var(--line,rgba(36,31,27,0.16))] bg-white p-0 text-[var(--ink,#241f1b)]! [&_svg]:block [&_svg]:size-4 max-[860px]:relative max-[860px]:z-[2] max-[860px]:inline-flex! max-[860px]:size-10 max-[860px]:border-[rgba(36,31,27,0.18)] max-[860px]:shadow-[0_1px_2px_rgba(10,6,3,0.06)] max-[860px]:[&_svg]:size-[18px]";

/** In the phone sheet its sides add to the sheet's own 12px: 20px, the header's and footer's edge. */
export const filtersBody =
  "min-w-0 max-[860px]:min-h-0 max-[860px]:flex-1 max-[860px]:overflow-x-hidden max-[860px]:overflow-y-auto max-[860px]:overscroll-contain max-[860px]:px-2 max-[860px]:pt-4 max-[860px]:pb-5";

export const filtersGroup = "mt-[var(--sp-4)] first:mt-0";

export const filtersLabel =
  "mb-[0.45rem] text-caption font-semibold tracking-[0.02em] text-copper capitalize";

export const filtersList = "m-0 list-none p-0";

export const railFilter =
  "block w-full cursor-pointer border-0 border-s border-[var(--line)] bg-transparent py-[0.32rem] ps-3 text-start text-label font-[inherit] text-[var(--ink-2,#6b5f53)]! transition-colors hover:border-s-[var(--copper)] hover:text-[var(--ink)]! aria-pressed:border-s-2 aria-pressed:border-[var(--copper)] aria-pressed:ps-[calc(0.75rem-1px)] aria-pressed:font-semibold! aria-pressed:text-[var(--ink)]!";

export const railFilterCount = "text-caption font-normal text-[var(--ink-2,#a09280)]";

export const filtersFoot =
  "hidden max-[860px]:block max-[860px]:flex-none max-[860px]:border-t max-[860px]:border-[var(--line)] max-[860px]:bg-[var(--cream,#faf6ee)] max-[860px]:px-5 max-[860px]:pt-[0.85rem] max-[860px]:pb-[calc(0.85rem+env(safe-area-inset-bottom,0px))]";

export const filtersApply =
  "inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full border border-copper bg-copper px-5 py-3 text-label font-semibold tracking-[0.02em] text-white! capitalize transition-colors hover:border-copper-deep hover:bg-copper-deep";

export const priceRange = "mt-[0.2rem]";

export const priceValues = "mb-2 flex justify-between gap-2 text-caption text-[var(--ink-2,#6b5f53)] [&_strong]:font-semibold [&_strong]:text-[var(--ink)]";

/** The whole bar takes a press (a handle jumps there); `touch-pan-y` keeps a sideways finger on the bar, not the page. */
export const priceSlider = "relative h-7 cursor-pointer touch-pan-y";

export const priceTrack =
  "pointer-events-none absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--line)]";

export const priceFill =
  "pointer-events-none absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-copper";

export const priceInput =
  "pointer-events-none absolute inset-x-0 top-0 m-0 h-7 w-full appearance-none bg-transparent [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:border-0 [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:mt-[-6px] [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-copper [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_var(--copper)] [&::-moz-range-track]:h-1 [&::-moz-range-track]:border-0 [&::-moz-range-track]:bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-copper [&::-moz-range-thumb]:shadow-[0_0_0_1px_var(--copper)]";

/** The count and the sort on one row above the products: the only space before the first row. */
export const toolbarRow = "flex flex-nowrap items-center justify-between gap-[var(--sp-3)] pb-[var(--sp-4)]";

/**
 * The listing's row, with Filters. Below 860 px it sticks under the site header (`--listing-sticky-top`, the header's
 * bottom edge, set by CatalogToolbar) so Filters and Sort stay at hand (UAE C87).
 */
export const toolbar =
  `${toolbarRow} max-[860px]:sticky max-[860px]:top-[var(--listing-sticky-top,0px)] max-[860px]:z-20 max-[860px]:-mx-[var(--chrome-edge,1rem)] max-[860px]:mb-3 max-[860px]:gap-2 max-[860px]:border-b max-[860px]:border-[var(--line)] max-[860px]:bg-[var(--cream)] max-[860px]:px-[var(--chrome-edge,1rem)] max-[860px]:py-2`;

export const filtersButton =
  "hidden cursor-pointer items-center gap-[0.4rem] rounded-full border border-[var(--brand-line)] bg-white px-4 text-label font-semibold tracking-[0.04em] text-[var(--ink)]! max-[860px]:inline-flex max-[860px]:min-h-9 max-[860px]:px-[0.85rem] max-[860px]:text-caption";

/** The line beside the sort: how many products, or what the search is doing. */
export const catalogStatus = "m-0 min-w-0 flex-1 text-body-sm text-[var(--ink-2,#6b5f53)]";

/** The same line between Filters and Sort on phones: centred, on one line. */
export const catalogCount =
  `${catalogStatus} max-[860px]:text-center max-[860px]:text-caption truncate max-[359px]:whitespace-normal max-[359px]:leading-tight`;

export const catalogCountLong = "max-[860px]:hidden";

export const catalogCountShort = "hidden max-[860px]:inline";

/** Below 860 px the sort sits in the toolbar's one row; its "Sort by" label is for screen readers. */
export const catalogSort =
  "inline-flex min-w-0 flex-none items-center gap-[0.6rem] max-[860px]:max-w-[50%] max-[860px]:gap-0";

export const catalogSortLabel =
  "text-caption font-semibold tracking-[0.02em] text-copper capitalize max-[860px]:sr-only";


export const emptyState =
  "mx-auto flex max-w-[460px] flex-col items-center px-4 py-[clamp(2.5rem,6vw,4.5rem)] pb-[clamp(3rem,7vw,5rem)] text-center";

export const emptyArt = "mb-6 h-auto w-[clamp(140px,22vw,180px)] opacity-90";

export const emptyEyebrow =
  "mb-2 text-caption font-semibold tracking-[0.02em] text-copper capitalize";

export const emptyTitle =
  `m-0 font-[family-name:var(--font-display)] ${stateTitleSize} font-normal text-[var(--ink)]`;

export const emptyText = "mt-3 text-body-sm leading-[1.65] text-[var(--ink-2)]";

export const emptyCta =
  "mt-7 inline-flex min-h-12 items-center justify-center rounded-full border border-copper bg-copper px-7 text-caption font-medium tracking-[0.02em] text-white! capitalize no-underline transition-colors hover:bg-copper-deep";

export const gridEmpty = "py-[var(--sp-6)] text-center text-base text-[var(--ink-2,#6b5f53)]";

/*
 * Collection banner slideshow (owner, 2026-12-12): slides side by side, one screen wide, swiped
 * or moved by arrows and dots. Arrows hide on phones (swipe); each dot answers a 44px tap.
 */
export const bannerSlideshow = "relative";

export const bannerSlideshowTrack =
  "flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

export const bannerSlideshowSlide = "h-full w-full flex-none snap-start";

export const bannerSlideshowArrow =
  "absolute top-1/2 z-[1] inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-white p-0 text-[var(--ink)] max-[767px]:hidden";

export const bannerSlideshowDots =
  "absolute inset-x-0 bottom-3 z-[1] flex items-center justify-center gap-4";

/** Stops / restarts the slideshow's own moving on (auto-moving content needs a stop control). */
export const bannerSlideshowPause =
  "relative inline-flex size-6 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-white p-0 text-[var(--ink)] after:absolute after:-inset-[10px] after:content-['']";

export const bannerSlideshowDot =
  "relative size-2.5 cursor-pointer rounded-full border border-white bg-[var(--ink)] p-0 opacity-50 aria-[current=true]:opacity-100 after:absolute after:-inset-[17px] after:content-['']";

/*
 * The title panel under a wide banner is the page's own light background (QA-15), so its copy
 * takes the page's text colours. The dark-panel colours (cream text) made the description
 * invisible on Concentrated Perfume Oils and Private (dev QA, 2026-12-12).
 */
export const catalogIntroOnLight =
  "mt-[0.9rem] max-w-measure-52 text-label leading-[1.6] text-[var(--ink-2)]";

export const catalogEyebrowOnLight =
  "m-0 mb-3 text-[length:var(--fs-eyebrow,0.68rem)] font-semibold tracking-[0.02em] text-copper capitalize";

export const catalogEmOnLight = "text-copper";

/** The collection's description at the end of the page, above the footer, close under the last cards. */
export const catalogAbout = "bg-[var(--cream)] pt-0 pb-[clamp(2rem,4vw,3rem)]";
/** The product grid's bottom space when the description follows it (the owner: less gap). */
export const catalogGridBeforeAbout = "pb-[clamp(1.5rem,2.5vw,2rem)]!";
export const catalogAboutInner =
  "flex flex-col items-center px-[clamp(1rem,3vw,2rem)] text-center text-[var(--ink)] [&_#collection-intro]:mt-0!";
