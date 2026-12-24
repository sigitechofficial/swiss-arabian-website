/** Tailwind stand-ins for home, catalog, and trending product cards. */

// U112: product photos are shown whole on every tile (catalogue photos are square on white; the
// tile is 4:5). Before, the main photo used object-cover and the hover photo was drawn 126% wide,
// so wide shots (a box beside the bottle) lost their sides.
const ingredients =
  "before:pointer-events-none before:absolute before:top-0 before:start-0 before:z-[4] before:aspect-[4/5] max-[767px]:before:aspect-[5/7] before:w-full before:origin-center before:scale-100 before:rounded-[4px] before:bg-center before:bg-no-repeat before:opacity-0 before:transition-[opacity,transform] before:duration-[0.6s] before:ease-[ease] before:will-change-[opacity,transform] before:content-[''] before:[background-image:var(--ingredients-bg),var(--tile-ground,var(--tile-product,none))] before:bg-white before:bg-blend-multiply before:[background-size:contain,cover] motion-reduce:before:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:before:opacity-100";

// `isolate`: the labels, heart and button stack inside their own card, never over a page bar (the
// product page's docked "Add" bar) that the card scrolls under.
export const productCard = "group relative isolate overflow-hidden";

/**
 * The second picture fading in on hover (the tile's ground with the picture on it). Only for a card
 * whose hover picture has loaded: on every card it turned one-picture cards white on hover (C61).
 */
export function withHoverPicture(cardClass: string, hoverLoaded: boolean): string {
  return hoverLoaded ? `${cardClass} ${ingredients}` : cardClass;
}

export const gridCard = `${productCard} flex-none`;

/**
 * A rail card: whole cards and a small, deliberate peek of the next at every width, never a card
 * cut through its picture and name (QA-45 phones, QA-58 tablets; the owner: "the second card
 * cutting out isn't looking good"). 2 + a peek on phones (~147px at 375, a ~25px peek), 3 + a peek on tablets,
 * 4 + a peek from 1024px. --strip-gap is the rail's gap (productStrip).
 */
const railCard =
  "flex-[0_0_calc((100%-4*var(--strip-gap))/4.2)] max-[1023px]:flex-[0_0_calc((100%-3*var(--strip-gap))/3.2)] max-[767px]:flex-[0_0_calc((100%-var(--strip-gap))/2.25)]";

export const stripCard = `${productCard} ${railCard} snap-start motion-reduce:transform-none!`;

export const trendCard = `group relative isolate [--tile-ground:var(--tile-trend)] flex ${railCard} snap-start flex-col overflow-hidden motion-reduce:transform-none!`;

// The design's tile: a soft gradient behind the bottle (--tile-product, --tile-trend: the brand's
// root-tokens.css; a brand without them keeps a plain white tile). Catalogue photos are on white, so
// every photo is multiplied onto the tile, or its white square would cover the gradient.
const mediaFrame =
  "relative isolate mb-4 aspect-[4/5] max-[767px]:aspect-[5/7] overflow-hidden rounded-[4px] bg-white bg-[image:var(--tile-product,none)] shadow-[0_6px_20px_rgba(60,40,25,0.06)]";

/**
 * The cards' tile for a small product picture outside a card grid (the menus, search's "New in"): the
 * same gradient, never a plain white square (owner, 2026-12-17). Give it its own aspect ratio.
 */
export const productTile =
  "relative isolate block overflow-hidden rounded-[4px] bg-white bg-[image:var(--tile-product,none)] [&_img]:size-full [&_img]:object-contain [&_img]:mix-blend-multiply";

/**
 * The cards' gradient for any other box that holds a product picture (bag and checkout lines, order
 * lines, subscription months, alerts…): every product picture on the site sits on the same tile
 * (owner, 2026-12-21: "everywhere on the swiss web we have gradient behind products"). Add it to the
 * box's own classes; its background colour stays the fallback for a brand without --tile-product, and
 * the photo is multiplied onto the tile only where the brand sets --tile-blend (the photos are on white).
 */
export const tileGround =
  "isolate bg-[image:var(--tile-product,none)] [&_img]:[mix-blend-mode:var(--tile-blend,normal)]";

export const cardMedia = `${mediaFrame} p-0`;

export const cardMediaInset = `${mediaFrame} p-[20%]`;

export const cardMediaSwap = "isolate";

export const trendMedia =
  "relative isolate block aspect-[4/5] max-[767px]:aspect-[5/7] overflow-hidden rounded-[4px] bg-white bg-[image:var(--tile-trend,none)] p-[20%]";

// Touch screens and phone widths show the Add to bag button on the photo all the time. The square
// catalogue photo is drawn at the top of the 4:5 tile at full width, so the free strip under it holds
// the button and the bottle shows whole, at full size (shrinking the photo made it look small).
// On phones the tile is a little taller (5:7) and the photo starts lower, so the bottle is under the
// label and the heart, not behind them.
const photoOnTop = "[@media(hover:none)]:object-top max-[767px]:object-top max-[767px]:pt-6!";

export const cardMediaLink = "block h-full w-full";

export const cardMediaLinkSwap = "relative block h-full w-full overflow-hidden";

export const cardImg = `h-full w-full object-contain p-0 mix-blend-multiply transition-transform duration-[0.6s] ease-[var(--ease,ease)] ${photoOnTop}`;

export const cardImgSwap = `relative z-[1] h-full w-full object-contain p-0 mix-blend-multiply transition-opacity duration-[0.6s] ease-[ease] will-change-[opacity] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-0 ${photoOnTop}`;

export const trendImg =
  "h-full w-full object-contain p-0 mix-blend-multiply transition-transform duration-500 ease-[var(--ease,ease)] group-hover:scale-110 group-focus-within:scale-110";

export const trendImgSwap = cardImgSwap;

/** Card media: fill the frame and draw a lighter bottle mark than the placeholder plate. */
export const cardBottle = "aspect-auto! h-full! bg-none! after:w-[58%]! after:opacity-45!";

export const cardLink =
  "absolute inset-0 z-[1] rounded-[4px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper";

export const cardAddSlot = "pointer-events-none absolute top-0 left-0 aspect-[4/5] max-[767px]:aspect-[5/7] w-full";

// Touch screens and phone-width windows: the button is always shown, in its hover colours (copper).
export const cardAddButton =
  "group/add pointer-events-none absolute bottom-[0.6rem] left-1/2 z-[5] inline-flex max-w-[calc(100%-1.75rem)] translate-x-[-50%] translate-y-2 cursor-pointer items-center justify-center gap-[0.4rem] rounded-full border border-[rgba(42,35,28,0.08)] bg-[#fffaf3] px-[1.2rem] py-[0.7rem] text-caption! font-semibold! tracking-[0.055em] whitespace-nowrap text-[#2a231c]! opacity-0 shadow-[0_10px_28px_rgba(42,28,16,0.14),0_1px_2px_rgba(42,28,16,0.05)] transition-[opacity,transform,background-color,color,border-color,box-shadow] duration-[var(--dur,0.4s)] ease-[var(--ease,ease)] group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100 hover:border-copper! hover:bg-copper! hover:text-white! focus-visible:border-copper! focus-visible:bg-copper! focus-visible:text-white! aria-pressed:border-copper! aria-pressed:bg-copper! aria-pressed:text-white! min-h-11 [&_svg]:size-4 [&_svg]:shrink-0 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:bottom-3 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:px-[1.05rem] [@media(hover:none)]:py-[0.72rem] [@media(hover:none)]:opacity-100 [@media(hover:none)]:border-copper! [@media(hover:none)]:bg-copper! [@media(hover:none)]:text-white! max-[767px]:pointer-events-auto max-[767px]:bottom-3 max-[767px]:translate-y-0 max-[767px]:px-[1.05rem] max-[767px]:py-[0.72rem] max-[767px]:opacity-100 max-[767px]:border-copper! max-[767px]:bg-copper! max-[767px]:text-white!";

/**
 * In the bag: - 1 + in the Add button's own place and height, always shown (not on hover only), so a
 * shopper sees on the card what the bag holds.
 */
export const cardQty =
  "pointer-events-auto absolute bottom-[0.6rem] inset-x-0 z-[5] mx-auto flex h-11 w-max max-w-[calc(100%-1rem)] items-center rounded-full bg-copper text-white shadow-[0_10px_28px_rgba(42,28,16,0.14),0_1px_2px_rgba(42,28,16,0.05)] [@media(hover:none)]:bottom-3 max-[767px]:bottom-3";

export const cardQtyButton =
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-white hover:bg-copper-deep focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white [&_svg]:size-4";

export const cardQtyValue = "min-w-7 text-center text-label font-semibold tabular-nums";

/** "Max 9 in bag" in the place of the count and +: it may take two short lines, never a wider card. */
export const cardQtyNote = "min-w-0 pe-4 text-center text-caption leading-tight font-semibold [text-wrap:balance]";

export const cardAddPlus = "group-aria-pressed/add:hidden";

/** "Add to bag" on desktop, "Add" on touch screens and phone widths, where the button sits on the photo. */
export const cardAddLabelLong = "[@media(hover:none)]:hidden max-[767px]:hidden";

export const cardAddLabelShort = "hidden [@media(hover:none)]:inline max-[767px]:inline";

export const cardAddCheck = "hidden group-aria-pressed/add:inline";

/** Heart, then "30% off" (CardCorner). Only the heart takes clicks: the badge leaves them to the card's link. */
export const cardCorner =
  "pointer-events-none absolute top-[10px] inset-e-[10px] z-[6] flex flex-col items-end gap-1.5 [&_button]:pointer-events-auto [&_button]:border-[var(--line,#d9ccb4)]! [&_button]:bg-[rgba(255,255,255,0.92)]! [&_button]:text-[var(--ink-2,#5b5148)]! [&_button:hover]:border-[var(--copper,#8c4435)]! [&_button:hover]:text-[var(--copper,#8c4435)]! [&_button[aria-pressed=true]]:border-[var(--copper,#8c4435)]! [&_button[aria-pressed=true]]:text-[var(--copper,#8c4435)]!";

/** A collection card whose product has no heart: the badge goes under the label's line. */
export const cardCornerUnderTag = "not-has-[button]:top-11";

/** "30% off": the merch label's square shape, in copper. */
export const cardSaleTag =
  "bg-copper px-2.5 py-1 text-caption leading-normal font-semibold whitespace-nowrap text-white max-[767px]:px-1.5 max-[767px]:py-[0.3em] max-[767px]:text-micro";

/** The merch label ("New", "Best seller"): the design's square sand label; a long one wraps inside it, never past its card. */
export const cardTags =
  "pointer-events-none absolute top-3 z-[5] m-0 text-caption inset-s-3 [&>span]:inline-block [&>span]:max-w-full [&>span]:bg-[var(--beige)] [&>span]:px-2.5 [&>span]:py-1 [&>span]:leading-normal [&>span]:font-semibold [&>span]:tracking-[0.12em] [&>span]:text-[var(--ink)] [&>span]:capitalize [&>span]:[overflow-wrap:anywhere] max-[767px]:text-micro max-[767px]:[&>span]:px-1.5 max-[767px]:[&>span]:py-[0.3em] max-[767px]:[&>span]:tracking-normal";

/**
 * The collection card's pills (merch badge, stock chip, "Only 3 left"), on the photo's top-start
 * corner at every size, ending 2.875rem from the card's end, clear of the heart (the 32px heart at
 * 10px plus a 4px gap; UAE-G865). On a two-column phone card the pills are smaller (text-micro, 10px,
 * tighter letters: the owner's choice) so "BEST SELLER" fits on one line beside the heart (~101px of ~106px at 375). Under the
 * photo they pushed that card's name and price ~37px below the row's other cards (QA-38).
 * From the second pill down they also end before the "30% off" badge under the heart (phones).
 */
export const cardTagStack =
  "pointer-events-none absolute top-3 z-[5] flex flex-col items-start gap-1.5 inset-s-3 inset-e-[2.875rem] [&_p]:static [&_p]:inset-auto [&_p]:top-auto empty:hidden max-[767px]:group-has-[[data-sale-tag]]:[&>p:nth-child(n+2)]:max-w-[calc(100%-1rem)]";

/**
 * A rail card (home) on a phone is ~147px wide, 17px less than a collection card: label and heart sit
 * 6px from the edges there, so "BEST SELLER" still fits on one line beside the heart.
 */
export const railTagStack = `${cardTagStack} max-[767px]:top-2.5 max-[767px]:inset-s-1.5 max-[767px]:inset-e-[2.625rem] max-[767px]:[&_p>span]:px-1 max-[767px]:[&_p>span]:tracking-[-0.03em]`;

export const railCorner = "max-[767px]:top-1.5 max-[767px]:inset-e-1.5";

/** Several small badges one under the other on a product photo, clear of the bottle (card designs, 2026-12-25). */
export const cardPhotoPill = "rounded-full px-2 py-[0.3em] text-micro leading-[1.25] font-semibold whitespace-nowrap";

export const cardStockChip =
  "m-0 text-caption [&>span]:inline-block [&>span]:max-w-full [&>span]:rounded-[0.9em] [&>span]:bg-[#716960] [&>span]:px-[0.75em] [&>span]:py-[0.4em] [&>span]:leading-[1.25] [&>span]:font-semibold [&>span]:tracking-[0.08em] [&>span]:text-white [&>span]:capitalize [&>span]:[overflow-wrap:anywhere] max-[767px]:text-micro max-[767px]:[&>span]:px-[0.6em] max-[767px]:[&>span]:py-[0.3em] max-[767px]:[&>span]:tracking-[0.04em]";

/**
 * The offer under a card's price ("Buy 3, 15% off"): a filled copper pill with a small tag mark
 * (QA-103, the owner approved the pill after comparing a reference grid: the offer must be seen at a
 * glance). White on copper, 6.9:1. Wraps inside the pill on narrow cards, never cut.
 * Medium weight (owner, 2026-12-17): bold, it shouted over the product's name.
 */
export const cardOfferLine =
  "mt-1.5 mb-0 inline-flex w-fit max-w-full items-start gap-[0.35em] rounded-full bg-copper px-2.5 py-1 text-caption leading-[1.3] font-medium text-white [&>svg]:mt-[0.18em] [&>svg]:size-[0.9em] [&>svg]:shrink-0";

/** "Only 3 left" (UAE-G103): the offer tag's shape, in the copper of urgency, never a timer. */
export const cardFewLeft =
  "m-0 max-w-full text-caption [&>span]:inline-block [&>span]:rounded-full [&>span]:bg-[#fffdf8] [&>span]:px-[0.75em] [&>span]:py-[0.4em] [&>span]:leading-[1.25] [&>span]:font-semibold [&>span]:text-copper [&>span]:ring-1 [&>span]:ring-copper/40 max-[767px]:text-micro max-[767px]:[&>span]:px-[0.6em] max-[767px]:[&>span]:py-[0.3em]";

/**
 * The scent's main notes above the name: small copper capitals, as in the design. On a phone two
 * notes ("ORIENTAL FLORAL · WOODY") often take two lines, so there every card keeps two lines for
 * them and the names and prices of one row stay level (owner, 2026-12-21).
 */
export const cardScent =
  "m-0 min-h-[1lh] text-caption leading-normal tracking-[0.08em] text-copper capitalize max-[767px]:min-h-[2lh] max-[767px]:line-clamp-2";

/** Always two lines tall, so the prices of one row sit level whether a name takes one line or two. */
export const cardName =
  "my-1 min-h-[2lh] font-[family-name:var(--font-display)] text-body-lg leading-[1.35] text-[var(--ink,#241f1b)] line-clamp-2";

export const cardNameDense =
  "my-1 min-h-[2lh] font-[family-name:var(--font-display)] text-body-sm leading-[1.35] text-[var(--ink,#241f1b)] line-clamp-2";

export const cardPrice = "text-label font-semibold text-[var(--copper,#8c4435)]";

export const cardPriceDense = "text-caption font-semibold text-[var(--copper,#8c4435)]";

export const relatedName = `${cardName} line-clamp-2 min-h-[2lh] leading-[1.35] max-[480px]:text-label`;

export const relatedPrice = `${cardPrice} max-[480px]:text-caption`;

/**
 * The scent's bottles. With a mouse: on hover (or keyboard focus), over the foot of the photo, just
 * above the Add button, so the card keeps its height (it lies on the photo's own box, as cardAddSlot).
 * Touch screens and phone widths have no hover: always shown, in a row under the price.
 */
export const cardSizesSlot =
  "pointer-events-none absolute inset-x-0 top-0 z-[5] flex aspect-[4/5] items-end px-2 pb-[4rem] opacity-0 transition-opacity duration-[var(--dur,0.4s)] group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:static [@media(hover:none)]:mt-1.5 [@media(hover:none)]:aspect-auto [@media(hover:none)]:h-11 [@media(hover:none)]:p-0 [@media(hover:none)]:opacity-100 max-[767px]:static max-[767px]:mt-1.5 max-[767px]:aspect-auto max-[767px]:h-11 max-[767px]:p-0 max-[767px]:opacity-100";

/** One line, scrolled when the bottles do not fit; centred over the photo. */
export const cardSizes =
  "relative mx-auto flex max-w-full gap-1.5 max-[767px]:gap-1 overflow-x-auto [scrollbar-width:none] group-hover:pointer-events-auto group-focus-within:pointer-events-auto [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:mx-0 max-[767px]:pointer-events-auto max-[767px]:mx-0 [&::-webkit-scrollbar]:hidden";

/** One bottle: its size, and its price under it. */
export const cardSize =
  "flex h-11 shrink-0 cursor-pointer flex-col items-center justify-center rounded-[0.625rem] border border-[var(--line)] bg-white px-2.5 text-caption leading-[1.3] whitespace-nowrap text-[var(--ink)] hover:border-copper focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper aria-pressed:border-copper aria-pressed:shadow-[inset_0_0_0_1px_var(--copper)] max-[767px]:px-1";

export const cardSizePrice = "font-semibold text-copper";

export const cardNote = "mt-[2px] text-caption text-[var(--ink-2,#5b5148)]";

export const trendBody = "pt-4";

export const productStrip =
  "m-0 flex list-none items-stretch [--strip-gap:clamp(1rem,2vw,1.5rem)] max-[767px]:[--strip-gap:0.75rem] gap-[var(--strip-gap)] overflow-x-auto p-0 [scrollbar-width:none] snap-x snap-mandatory [scroll-padding-inline:0] rtl:[direction:rtl] [&::-webkit-scrollbar]:hidden";
