import { landingHeadingSize } from "./headingSize";

/** Tailwind stand-ins for the home page. */

/**
 * 80% of the screen less the header, but never under 25rem while that fits below the header: on a
 * short laptop screen (1920x1080 at 150%, about 600px high) the 80% left under 300px for the words.
 */
export const hero =
  "relative flex h-[max(min(25rem,100dvh-var(--site-header-h,9.25rem)),80dvh-var(--site-header-h,9.25rem))] max-h-[max(min(25rem,100dvh-var(--site-header-h,9.25rem)),80dvh-var(--site-header-h,9.25rem))] min-h-[calc(80dvh-var(--site-header-h,9.25rem))] items-center overflow-hidden text-white [overflow-anchor:none]";

/**
 * A hero of banners that print their own words: the box takes the artwork's shape (its size from
 * the media library), the desktop art's above 700 px and the phone art's below, so no word is ever
 * cropped (QA-33: on a tablet the 80%-of-screen box cut ~70% off a 3840x1000 banner).
 */
export const heroArtShaped =
  "relative flex aspect-[var(--hero-art-wide)] w-full items-center overflow-hidden text-white [overflow-anchor:none] max-[700px]:aspect-[var(--hero-art-phone)]";

/** As heroArtShaped above 700 px; on phones the usual hero height (the phone art's size is unknown). */
export const heroArtShapedWide =
  "relative flex w-full items-center overflow-hidden text-white [overflow-anchor:none] min-[701px]:aspect-[var(--hero-art-wide)] max-[700px]:h-[calc(80dvh-var(--site-header-h,9.25rem))]";

/**
 * The home page's two backgrounds, taking turns down the page as in the design: cream, then the
 * deeper cream. Counted over the toned sections really on the page, so any order the admin sets (or
 * a section with nothing to show) keeps them alternating. Picture sections (hero, bundle offer,
 * story, image banner) keep their picture and are not counted. `--home-tone` is the section's own
 * colour, for edges that fade into it.
 */
export const homeTone =
  "home-tone bg-[var(--home-tone)] [--home-tone:var(--cream)] nth-[even_of_.home-tone]:[--home-tone:var(--cream-2)]";

/** A section straight after the home sections (the FAQ): the tone the last of them did not use. */
export const homeToneNext =
  "[:has(>.home-tone:nth-child(odd_of_.home-tone):nth-last-child(1_of_.home-tone))~&]:bg-[var(--cream-2)]";

/**
 * The SEO text under the home page, on cream: no line above it when the last home section is on the
 * deeper cream, whose colour already ends there (owner, 2026-12-25).
 */
export const noLineAfterDeepTone =
  "[main:has(.home-tone:nth-child(even_of_.home-tone):nth-last-child(1_of_.home-tone)):not(:has([data-seo-faq]))~&]:border-t-0";

/** The hero's media box (the dimming gradient is added only under live words, UAE-G826). */
const heroMediaBase = "absolute inset-0 isolate overflow-hidden bg-[#14100c]";

export const heroMedia = `${heroMediaBase} before:pointer-events-none before:absolute before:inset-0 before:z-[1] before:bg-[linear-gradient(90deg,rgba(24,16,11,0.8)_0%,rgba(24,16,11,0.45)_46%,rgba(24,16,11,0.12)_100%)] before:content-[''] max-[700px]:before:bg-[linear-gradient(0deg,rgba(24,16,11,0.78)_0%,rgba(24,16,11,0.35)_55%,rgba(24,16,11,0.3)_100%)]`;

/** The hero's media box without the dimming gradient: a banner that carries its own words (UAE-G826). */
export const heroMediaPlain = heroMediaBase;

export const heroGlow =
  "pointer-events-none absolute inset-0 z-[2] bg-[radial-gradient(40%_50%_at_78%_62%,rgba(255,190,120,0.45),transparent_70%),linear-gradient(0deg,rgba(20,14,10,0.66),rgba(20,14,10,0.05)_55%)]";

// Clicks pass through the words layer to the slide's picture link (C64); its buttons still take them.
/** The hero's words rise in as the page opens (CSS only, so nothing waits for JavaScript). */
export const heroInner =
  "animate-home-rise motion-reduce:animate-none pointer-events-none relative z-[2] w-full py-[clamp(1.75rem,5vh,3.25rem)] [&_a]:pointer-events-auto [&_button]:pointer-events-auto";

/**
 * The hero's words as one block. The photo and its dimming are drawn for words on the left (the dark
 * side: heroMedia's gradient runs from the left, heroGlow lights the right), so on a right-to-left page
 * the block stays on that side from tablet up, its text still reading from the right; it no longer
 * lands on the product in the photo (Abeeha, 2026-12-24). Phones stack the words under a vertical dim.
 */
export const heroWords = "min-[701px]:w-fit min-[701px]:max-w-full min-[701px]:rtl:ms-auto";

export const heroEyebrow =
  "m-0 inline-flex items-center gap-3 text-caption! font-semibold! tracking-[0.26em] text-[var(--copper-light)]! capitalize before:h-px before:w-7 before:bg-current before:opacity-70 before:content-['']";

export const heroTitle =
  "my-[0.85rem] mb-4 max-w-measure-13 text-[clamp(1.7rem,3.2vw,2.85rem)]! leading-[1.12]! font-normal! tracking-normal! max-[700px]:max-w-measure-14 max-[700px]:text-[clamp(1.55rem,7vw,2.1rem)]!";

export const heroLead =
  "m-0 max-w-measure-38 text-body! leading-[1.65]! text-white/78!";

export const heroCta =
  "mt-[1.65rem] flex flex-col items-stretch gap-3 max-[700px]:w-full min-[701px]:flex-row min-[701px]:flex-wrap min-[701px]:items-center";

const heroBtn =
  "inline-flex min-h-12 w-full cursor-pointer items-center justify-center border px-[1.45rem] font-[family-name:var(--font-sans)] text-caption! font-medium! tracking-[0.14em] capitalize no-underline transition-[background,color,border-color] duration-300 min-[701px]:w-auto";

export const heroBtnSolid = `${heroBtn} border-copper bg-copper text-white! hover:border-copper-deep hover:bg-copper-deep hover:text-white!`;

export const heroBtnGhost = `${heroBtn} border-white/55 bg-transparent text-white! hover:border-white hover:bg-white hover:text-[var(--ink,#241f1b)]!`;

export const heroSwiper = "group/swiper absolute inset-0 z-0 overflow-hidden";

export const heroSlide =
  "absolute inset-0 overflow-hidden will-change-[opacity]";

/** Covers the slide picture: a click anywhere on the banner opens its page (C64). */
export const heroSlideLink =
  "absolute inset-0 z-[3] block cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white";

export const heroImg =
  "absolute inset-0 size-full object-cover object-[58%_50%] motion-reduce:transition-none!";

export const heroArrow =
  "absolute top-1/2 z-[3] grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/35 bg-[rgba(20,14,10,0.35)] text-white! opacity-0 transition-[opacity,background,border-color] duration-300 group-hover/swiper:opacity-100 focus-visible:opacity-100 hover:border-white/60 hover:bg-[rgba(20,14,10,0.6)] max-[620px]:hidden [&_svg]:size-[18px]";

/** Previous on the start side, next on the end side; the chevrons turn round on right-to-left pages (UAE-G872). */
export const heroArrowPrev = "start-[var(--chrome-edge,1.5rem)] rtl:[&_svg]:-scale-x-100";

/** Slide position dots, on every screen size (phones have no arrows): 44px tall tap targets (UAE-G826). */
export const heroDots =
  "absolute inset-x-0 bottom-1 z-[4] m-0 flex list-none justify-center gap-0 p-0";

export const heroDot =
  "group/dot grid h-11 w-8 cursor-pointer place-items-center border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:-outline-offset-8 focus-visible:outline-white";

export const heroDotMark =
  "block h-1.5 w-1.5 rounded-full bg-white/55 shadow-[0_0_0_1px_rgba(0,0,0,0.25)] transition-[width,background] duration-300 group-aria-[current=true]/dot:w-5 group-aria-[current=true]/dot:bg-white";

export const heroArrowNext = "end-[var(--chrome-edge,1.5rem)] rtl:[&_svg]:-scale-x-100";

/** Stops and restarts the slideshow, beside the dots, on every screen size (UAE-G881: touch had no pause). */
export const heroPlayToggle =
  "grid h-11 w-10 cursor-pointer place-items-center border-0 bg-transparent p-0 text-white! drop-shadow-[0_0_1px_rgba(0,0,0,0.6)] focus-visible:outline-2 focus-visible:-outline-offset-8 focus-visible:outline-white [&_svg]:size-3.5";

export const featureCards = `${homeTone} py-[clamp(1rem,2vw,1.25rem)]`;

/**
 * The trust boxes line up as a grid: each box spans two rows (title, text) that it shares with the
 * boxes beside it (subgrid), so in a row every title starts level and every text starts level,
 * whichever title or text wraps (owner, 2026-12-18: "this looks uneven").
 */
export const featureCardsList =
  "grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[767px]:gap-2";

/*
 * Trust boxes, design "B2" (owner, 2026-12-18): a warm card with the ingredient photo in its top
 * end corner, fading into the card in a quarter circle, on every screen size (the owner asked for
 * the phone's corner on desktop too). Every box has the same shape: line 1 regular, line 2 bold,
 * then the text; the grid above keeps titles and texts level across a row. The text never runs
 * under the photo: beside a photo it keeps clear of the corner
 * (featureCardCopyBesidePhoto).
 */
export const featureCard =
  "relative row-span-2 grid grid-rows-subgrid gap-y-0 overflow-hidden rounded-[8px] bg-[#f7f5f4]";

export const featureCardBox =
  "row-span-2 grid grid-rows-subgrid gap-y-0 px-[18px] py-4 max-[767px]:p-3";

/**
 * Card photo: a square in the top end corner (88px; 58px on phones), cropped to fill, its white
 * background melted into the card (multiply) and faded in a quarter circle towards the text.
 * Right to left, the photo is mirrored so the ingredient still runs off the card's outer edge.
 */
export const featureCardImage =
  "pointer-events-none absolute top-0 end-0 size-[88px] max-[767px]:size-[58px] [&_img]:block [&_img]:size-full [&_img]:object-cover [&_img]:object-right [&_img]:mix-blend-multiply [&_img]:[mask-image:radial-gradient(circle_at_100%_0,#000_52%,transparent_76%)] rtl:[&_img]:-scale-x-100";

export const featureCardCopy =
  "row-span-2 grid min-w-0 grid-rows-subgrid gap-y-1 text-start max-[767px]:gap-y-2 [&_[data-feature-title]]:m-0 [&_[data-feature-title]]:font-[family-name:var(--font-display)] [&_[data-feature-title]]:text-body-sm [&_[data-feature-title]]:leading-5 [&_[data-feature-title]]:font-normal [&_[data-feature-title]]:tracking-[0.02em] [&_[data-feature-title]]:text-[var(--ink,#241f1b)] [&_[data-feature-line]]:block [&_strong]:font-semibold [&_strong]:text-body-lg [&_strong]:leading-6 max-[767px]:[&_strong]:text-body-sm max-[767px]:[&_strong]:leading-5 [&_p]:m-0 [&_p]:text-caption [&_p]:leading-[15px] [&_p]:tracking-[0.02em] [&_p]:text-[var(--ink-2,#5b5148)]";

/**
 * Text beside a corner photo. Desktop: all of it keeps clear of the 88px corner. Phones: only the
 * title does; the shorter 58px corner ends above the line of text, which then uses the full width.
 */
export const featureCardCopyBesidePhoto = `${featureCardCopy} relative z-10 pe-[66px] max-[767px]:pe-0 max-[767px]:[&_[data-feature-title]]:pe-11`;

/**
 * The home page's one vertical rhythm: every standard home section keeps this same space
 * above and below its content, so the gap between any two sections is always the same.
 * Full-width banners (hero, bundle campaign, story) carry no space of their own, and the
 * "why choose us" strip has the same. 16px on phones, 20px on desktop (owner, 2026-12-25: was
 * 24 and 32), always more between two sections than between a heading and its own content.
 */
export const homeSectionSpace = "py-[clamp(1rem,2vw,1.25rem)]";

export const sectionBlock = homeSectionSpace;

/** The one gap between a section's heading and its content. */
export const headSpace = "mb-[clamp(0.75rem,1.6vw,1rem)]";

export const sectionHead = `${headSpace} max-w-measure-60`;

/**
 * A section's title with its "View all" link. On phones they stay on one row too (QA-44, the
 * owner: "view all button is going under, and that's taking too much of space").
 */
export const sectionHeadRow =
  "flex max-w-none items-center justify-between gap-6 max-[760px]:gap-3 [&>*:first-child]:min-w-0";

// Homepage section titles (h2) share one look whatever case the admin text was typed in (C117:
// "NEW LAUNCHES" next to "Shop by categories"): the first letter of each word in capitals, like the
// menu (Swiss Arabian, 2026-12-24); `titleWords` lowers what was typed all in capitals.
// Phones: 24px with tighter letters (owner, 2026-12-26; 16px before, QA-44, which kept every title on
// one line at 375). The longest, "Shop by Fragrance Notes", takes two lines there.
export const sectionTitle =
  `my-3 mb-4 first:mt-0 last:mb-0 ${landingHeadingSize} leading-[1.15] tracking-[0.02em] capitalize max-[767px]:tracking-[0.01em]`;

export const sectionTitleFlush = "mt-0! mb-0!";

export const lead =
  "max-w-measure-62 text-base leading-[1.7] text-[var(--ink-2,#5b5148)]";

/** Phones: a 12px label with a 44px-tall tap area (padding, not a bigger font; QA-44). */
export const linkUnderline =
  "relative pb-0.5 max-[767px]:inline-flex max-[767px]:min-h-11 max-[767px]:items-center max-[767px]:text-caption! max-[767px]:after:bottom-3 text-label font-semibold tracking-[0.08em] text-copper capitalize after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-copper after:transition-transform after:duration-400 after:ease-[cubic-bezier(0.22,0.61,0.36,1)] after:content-[''] hover:after:scale-x-100";

export const linkUnderlineLight = "text-white! after:bg-[var(--beige,#e8d8bb)]";

export const collectionsSection = homeTone;

export const collectionGrid =
  "grid auto-rows-[26rem] grid-cols-4 gap-4 max-[1100px]:auto-rows-[420px] max-[1100px]:grid-cols-2 max-[760px]:auto-rows-[280px] max-[480px]:auto-rows-[220px] max-[480px]:gap-3";

export const collectionCard =
  "group/card relative isolate flex min-h-0 items-end overflow-hidden rounded-[8px] text-white after:absolute after:inset-0 after:-z-[1] after:bg-[linear-gradient(0deg,rgba(30,18,12,0.7),rgba(30,18,12,0.05)_60%)] after:content-['']";

export const collectionArt =
  "absolute inset-0 -z-[2] size-full origin-bottom scale-[1.38] object-cover object-bottom transition-transform duration-[800ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] group-hover/card:scale-[1.46] max-[1100px]:scale-[1.08] max-[1100px]:object-[center_24%] max-[1100px]:group-hover/card:scale-[1.12]";

export const collectionArtProduct =
  "origin-[center_18%] scale-[1.04] object-[center_18%] group-hover/card:scale-110 max-[1100px]:scale-[1.02] max-[1100px]:group-hover/card:scale-[1.08]";

/**
 * Tiles whose picture carries its own words (UAE C83), in the picture's own portrait shape (9:13),
 * shown whole: two across on phones and tablets, four on desktop. There a tile is 416px tall in the
 * 1200px container (`collectionGrid`'s rows match), so it fits on a laptop screen under the menu
 * (Swiss Arabian, 2026-12-24; it replaces the 616px of 2026-12-18).
 */
export const collectionGridArtwork =
  "grid grid-cols-4 gap-4 max-[1100px]:grid-cols-2 max-[480px]:gap-3";

export const collectionCardArtwork =
  "group/card relative isolate flex aspect-[9/13] items-end justify-center overflow-hidden rounded-[8px] bg-[var(--cream-2)] text-white";

export const collectionArtWhole =
  "absolute inset-0 -z-[2] size-full object-cover object-center transition-transform duration-[800ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] group-hover/card:scale-[1.03] motion-reduce:transition-none";

export const collectionBodyArtwork = "grid justify-items-center p-[clamp(0.75rem,2.5vw,1.5rem)]";

export const collectionBody = "grid gap-2 p-8 max-[480px]:gap-1 max-[480px]:p-3";

export const collectionTitle =
  "text-[clamp(1.2rem,1.8vw,1.55rem)]! leading-[1.05] font-medium";

export const notesShop = `${homeTone} ${homeSectionSpace}`;

export const notesHead = `${headSpace} max-w-none`;

/**
 * Scent family cards (the owner's approved display, 2026-12-30): each family's picture is a photo
 * card on the page's background, the eight side by side on a desktop, scrolling on smaller screens.
 * The pictures the admin uploads share one crop and carry no words: the white card is 57% of the
 * picture, near its centre; the page prints the family's name in the card's bottom margin (centre
 * 85.4% down), in the shopper's language, so Arabic reads Arabic.
 */
export const notesStrip =
  "m-0 flex list-none items-start gap-0 overflow-x-auto p-0 [scroll-padding-inline:0] [scroll-snap-type:x_mandatory] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&_li]:w-[clamp(150px,30vw,210px)] [&_li]:shrink-0 [&_li]:[scroll-snap-align:start] min-[1024px]:[&_li]:w-[12.5%]";

export const notesItem =
  "relative block w-full [container-type:inline-size] text-[var(--ink,#241f1b)] no-underline";

export const notesArt =
  "block aspect-square w-full [&_img]:block [&_img]:size-full [&_img]:object-contain [&_img]:transition-transform [&_img]:duration-500 group-hover/note:[&_img]:-translate-y-1 motion-reduce:group-hover/note:[&_img]:translate-none";

export const notesLabel =
  "absolute inset-x-0 top-[85.4%] mx-auto w-[52cqw] -translate-y-1/2 text-center text-[max(10px,4.4cqw)] leading-[1.1] font-medium tracking-[0.08em] text-[var(--copper)] uppercase transition-transform duration-500 group-hover/note:-translate-y-[calc(50%+0.25rem)] motion-reduce:group-hover/note:-translate-y-1/2";

/**
 * The rail's arrows, from 768px up. Phones swipe the row (the next card peeks in) and show none
 * (Swiss Arabian, 2026-12-24; it replaces QA-45, which had brought them back there).
 */
const stripControls =
  "mt-6 flex items-center justify-end max-[767px]:hidden";

/** Above the row, whose room for the card shadows reaches under the arrows. */
export const railControls = `${stripControls} relative z-[1]`;

export const stripArrows = "flex gap-2";

/**
 * A row whose arrows sit beside its heading from 768px up (phones have none), so they add no band
 * of their own under the row. Goes on the box that holds the heading, the row and the arrows, in
 * that order.
 */
export const headedStrip =
  "min-[768px]:grid min-[768px]:grid-cols-[minmax(0,1fr)_auto] min-[768px]:[&>header]:self-center min-[768px]:[&>ul]:col-span-2 min-[768px]:[&>ul]:row-start-2 min-[768px]:[&>ul]:min-w-0";

/** The arrows of a `headedStrip`. */
export const headedStripControls = `${headSpace} col-start-2 row-start-1 ms-4 flex items-center self-center max-[767px]:hidden`;

/** 32px, as the hearts on the cards beside them (owner, 2026-12-28; 46px before). The area to press reaches 4px past the circle. */
export const arrowOutline =
  "relative inline-flex size-8 before:absolute before:-inset-1 before:rounded-full before:content-[''] cursor-pointer items-center justify-center rounded-full border border-[var(--line,#d9ccb4)] bg-transparent text-[var(--ink,#241f1b)]! transition-[border-color,color,opacity] duration-400 hover:border-copper hover:text-copper! disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-[var(--line,#d9ccb4)] disabled:hover:text-[var(--ink,#241f1b)]! [&_svg]:size-4 rtl:[&_svg]:-scale-x-100";

export const eyebrow =
  "text-caption! font-semibold! tracking-[0.18em] text-copper capitalize";

export const trendingSection = `${homeTone} ${sectionBlock}`;

export const trendTitleRow =
  "flex flex-row items-center justify-between gap-4 rtl:flex-row-reverse";

export const productsBand = `${homeTone} ${homeSectionSpace}`;

export const productsBandHead = `${headSpace} ${sectionHeadRow}`;

export const productsBandTitleEm = "text-inherit not-italic";

/** The rail reaches 16px past the page column, which from 1200 to 1231px is the whole window: clipped, no sideways scroll. */
export const reviewsSection = `${homeTone} ${homeSectionSpace} overflow-x-clip`;

export const reviewsRating =
  "inline-flex flex-wrap items-center gap-3 text-body text-[var(--ink-2,#5b5148)] [&_strong]:text-[var(--ink,#241f1b)]";

export const stars = "leading-none tracking-[0.1em] text-[var(--gold,#b98a4b)]";

/**
 * One row of cards for reviews and plans: three plans or four reviews across on desktop, one with the
 * next peeking in
 * from 900px down (UAE C84). More cards scroll (swipe, trackpad, keyboard or `RailArrows`); fewer
 * sit in the middle. The padding leaves room for the cards' shadows, which scrolling would cut;
 * it ends under the heading and at the section's end, so the keyboard outline crosses neither.
 */
export const cardRail =
  "-mx-4 -mt-4 -mb-5 flex list-none snap-x snap-mandatory items-stretch gap-6 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pt-4 pb-9 focus-visible:-outline-offset-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-[900px]:-mx-[var(--gutter,1.5rem)] max-[900px]:gap-4 max-[900px]:scroll-px-[var(--gutter,1.5rem)] max-[900px]:px-[var(--gutter,1.5rem)]";

/** The reviews row: its cards sit closer than the plans (owner, 2026-12-26). */
export const reviewRail = `${cardRail} gap-3! max-[900px]:gap-2.5!`;

/**
 * Two rows of reviews on a wide screen, filled column by column, so more of them scroll sideways as
 * in one row. A phone keeps the single row to swipe: two would push the page down by a screen.
 */
export const reviewRailTwo = `${reviewRail} min-[900px]:grid min-[900px]:auto-cols-[calc((100%-1.5rem)/3)] min-[900px]:grid-flow-col min-[900px]:grid-rows-2 min-[900px]:[justify-content:safe_center] min-[1100px]:auto-cols-[calc((100%-2.25rem)/4)] min-[900px]:[&>li]:m-0 min-[900px]:[&>li]:w-full`;

/** The button to every review, under the cards (the row's own shadow space is above it). */
export const reviewsAll = "col-span-2 mt-1 text-center";

const railCardPlace = "shrink-0 snap-start first:ms-auto last:me-auto";
const railCard = `${railCardPlace} w-[calc((100%-3rem)/3)] max-[900px]:w-[85%] max-[900px]:max-w-[420px] max-[900px]:only:w-full`;

/** Smaller than a plan card: four across from 1100px, and more of the next one on a phone (owner, 2026-12-26). */
export const reviewCard =
  `${railCardPlace} relative w-[calc((100%-1.5rem)/3)] min-[1100px]:w-[calc((100%-2.25rem)/4)] max-[900px]:w-[min(66vw,280px)] max-[900px]:only:w-full flex flex-col gap-2 rounded-[8px] bg-white p-5 max-[900px]:p-4 text-start shadow-[0_10px_30px_rgba(60,40,25,0.05)]`;

export const reviewMark =
  "absolute top-[0.35rem] end-4 font-[family-name:var(--font-display)] text-[2.75rem] leading-none text-[var(--sand,#ece0c9)]";

export const reviewStars = `${stars} text-body-sm`;

export const reviewBody =
  "flex-1 font-[family-name:var(--font-display)] text-body-sm leading-[1.55] text-[var(--ink,#241f1b)]";

export const reviewFoot =
  "flex flex-col gap-[0.15rem] border-t border-[var(--line,#d9ccb4)] pt-2.5";

export const reviewName =
  "min-w-0 truncate text-label font-semibold tracking-[0.08em] text-[var(--ink,#241f1b)] capitalize";

/** Name, and a verified buyer's tick after it. */
export const reviewWho = "flex items-center gap-1.5";

/** One line, there on every card once one of them names a product: the names and rules stay level. */
export const reviewProduct =
  "min-h-[1lh] truncate text-caption tracking-[0.06em] text-copper capitalize";

export const story =
  "relative flex min-h-[clamp(460px,72vh,640px)] items-center justify-center overflow-hidden bg-[#5a3826] text-center text-white";

export const storyBg =
  "absolute inset-x-0 top-[-20%] z-0 h-[140%] bg-[#5a3826] bg-cover bg-center bg-no-repeat will-change-transform motion-reduce:top-0 motion-reduce:h-full";

export const storyScrim =
  "absolute inset-0 z-[1] bg-[linear-gradient(180deg,rgba(40,16,8,0.42),rgba(40,16,8,0.62))]";

export const storyInner =
  "relative z-[2] max-w-[42rem] px-[var(--gutter,1.5rem)] py-[clamp(3.5rem,10vw,6rem)]";

export const storyEyebrow =
  "m-0 mb-[1.1rem] inline-flex items-center justify-center gap-3 text-caption! font-semibold! tracking-[0.28em] text-[var(--copper-light)]! capitalize before:h-px before:w-[34px] before:bg-current before:opacity-75 before:content-['']";

export const storyTitle =
  `m-0 mb-[1.15rem] font-[family-name:var(--font-display)] ${landingHeadingSize} leading-[1.1] tracking-[0.005em] text-white! capitalize [text-shadow:0_1px_24px_rgba(0,0,0,0.28)] [&_em]:font-normal [&_em]:text-inherit [&_em]:italic`;

/** Phones: four lines, the rest is on the page the button opens. */
export const storyTextTeaser = "max-[750px]:line-clamp-4";

export const storyText =
  "mx-auto mb-7 max-w-[36rem] text-[clamp(0.95rem,1.5vw,1.05rem)] leading-[1.65] text-[#f3e6dd]";

export const storyCta =
  "inline-flex min-h-12 items-center justify-center rounded-full bg-copper px-[1.6rem] text-caption! font-medium! tracking-[0.12em] text-white! capitalize no-underline transition-[background,transform] duration-250 hover:-translate-y-px hover:bg-copper-deep hover:text-white!";

export const plansSection = `${homeTone} ${sectionBlock} overflow-x-clip`;

export const planCard =
  `${railCard} flex flex-col gap-2 rounded-[8px] bg-white p-[clamp(1.25rem,2.1vw,1.85rem)] shadow-[0_10px_30px_rgba(60,40,25,0.05)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_20px_44px_rgba(60,40,25,0.08)]`;

/**
 * The highlighted plan ("Most popular"): a dark 2px line like the chosen plan on the subscriptions
 * page (owner 2026-12-18), drawn inside the card so its size and contents do not move.
 */
export const planCardFeatured = "shadow-[0_24px_56px_rgba(60,40,25,0.1)] ring-2 ring-inset ring-[var(--ink)]";

export const planHead =
  "flex min-h-[1.6rem] items-center justify-between gap-2";

export const planName = "text-body-lg font-semibold tracking-[0.02em]";

export const planBadge =
  "rounded-[2px] bg-copper px-[0.52rem] py-[0.28rem] text-caption! font-semibold! tracking-[0.1em] text-white! capitalize whitespace-nowrap";

export const planPrice = "flex items-baseline gap-[0.35rem]";

export const planAmount =
  "text-display-sm font-bold tracking-[-0.01em] text-[var(--ink,#241f1b)]";

export const planPer = "text-caption text-[var(--ink-2,#5b5148)]";

export const planDesc = "text-label text-[var(--ink-2,#5b5148)]";

export const planRule =
  "my-2 h-0 w-full border-0 border-t border-[var(--line,#d9ccb4)]";

export const planFeatures =
  "grid flex-1 content-start list-none gap-2 p-0 [&_li]:relative [&_li]:ps-[1.45rem] [&_li]:text-label [&_li]:text-[var(--ink,#241f1b)] [&_li]:before:absolute [&_li]:before:start-0 [&_li]:before:top-[0.22em] [&_li]:before:h-[6px] [&_li]:before:w-[11px] [&_li]:before:-rotate-45 [&_li]:before:border-b-[1.6px] [&_li]:before:border-s-[1.6px] rtl:[&_li]:before:border-s-0 rtl:[&_li]:before:border-e-[1.6px] [&_li]:before:border-copper [&_li]:before:content-['']";

const planBtn =
  "mt-2 inline-flex min-h-12 w-full cursor-pointer items-center justify-center border px-8 text-label! font-medium! tracking-[0.08em] capitalize no-underline transition-[background,color,border-color] duration-300";

export const planCta = `${planBtn} border-copper bg-copper text-white! hover:border-copper-deep hover:bg-copper-deep hover:text-white!`;

export const planCtaGhost = `${planBtn} border-copper bg-transparent text-copper! hover:bg-copper hover:text-white!`;

export const bottle =
  "relative grid aspect-square w-full place-items-center overflow-hidden bg-[radial-gradient(120%_80%_at_50%_18%,rgba(255,255,255,0.55),transparent_60%),linear-gradient(160deg,var(--sand,#ece0c9),var(--beige,#e8d8bb))] after:pointer-events-none after:aspect-[3/4] after:w-[34%] after:max-w-[120px] after:bg-[url('data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 120 160%27 fill=%27none%27 stroke=%27%238c4435%27 stroke-width=%272.4%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Crect x=%2744%27 y=%276%27 width=%2732%27 height=%2720%27 rx=%274%27/%3E%3Cpath d=%27M51 26v11h18V26%27/%3E%3Crect x=%2720%27 y=%2737%27 width=%2780%27 height=%27115%27 rx=%2716%27/%3E%3Crect x=%2737%27 y=%2776%27 width=%2746%27 height=%2740%27 rx=%273%27 stroke-opacity=%27.6%27/%3E%3Cpath d=%27M32 54v34%27 stroke-opacity=%27.4%27/%3E%3Cpath d=%27M50 96h20%27 stroke-opacity=%27.6%27/%3E%3C/svg%3E')] after:bg-contain after:bg-center after:bg-no-repeat after:opacity-50 after:content-['']";
