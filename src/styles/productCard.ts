/** Tailwind stand-ins for home, catalog, and trending product cards. */

/**
 * The corner of every product photo and product card on the site: cards, bag, checkout, orders, menus (owner,
 * 2026-12-26; there were five sizes, 4 to 12px). Change it here and it changes everywhere. Written
 * out, because rounded-lg is 4px on this site (--radius-lg).
 */
export const photoCorner = "rounded-[8px]";

// U112: product photos are shown whole on every tile (catalogue photos are square on white; the
// tile is 4:5). Before, the main photo used object-cover and the hover photo was drawn 126% wide,
// so wide shots (a box beside the bottle) lost their sides.
const ingredients =
  "before:pointer-events-none before:absolute before:top-0 before:start-0 before:z-[4] before:aspect-[18/19] min-[768px]:[@media(hover:none)]:before:aspect-[4/5] min-[768px]:before:max-h-[max(18rem,calc(100svh-17rem))] max-[767px]:before:aspect-[5/7] before:w-full before:origin-center before:scale-100 before:rounded-[8px] before:bg-center before:bg-no-repeat before:opacity-0 before:transition-[opacity,transform] before:duration-[0.6s] before:ease-[ease] before:will-change-[opacity,transform] before:content-[''] before:[background-image:var(--ingredients-bg),var(--tile-product,none)] before:bg-white before:bg-blend-multiply before:[background-size:contain,cover] motion-reduce:before:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:before:opacity-100";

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

/**
 * Between the product cards of every product grid (owner, 2026-12-26): 16px side by side and 32px
 * between rows; on phones 8px and 16px. A grid's cards keep room for one name line (`--name-lines`):
 * the row grows only when one of its names needs two, so no empty line stands under a row of short names.
 *
 * Every card stands on three lines of the grid (photo, scent and stars, the rest) that its row shares
 * (`gridRowCard`, `gridCardText`): when one card of a row names a scent, the others keep that line
 * empty and all the names start level; a row without any scent has no such line (owner, 2026-12-26).
 * The three lines must touch, so the space between rows is each card's own bottom margin,
 * and the grid takes the last row's back.
 */
export const productGridGap =
  "-mb-8 max-[767px]:-mb-4 gap-x-4 gap-y-0 max-[767px]:gap-x-2 [--name-lines:1] [--scent-line:0px] [&>li]:row-span-3 [&>li]:mb-8 max-[767px]:[&>li]:mb-4";

export const gridCard = `${productCard} flex-none`;

/** A card of a product grid (`productGridGap`). */
export const gridRowCard = `${gridCard} grid grid-cols-[minmax(0,1fr)] grid-rows-subgrid`;

/** Its words: the scent on the row's second line, everything else on the third. */
export const gridCardText = "row-span-2 grid grid-cols-[minmax(0,1fr)] grid-rows-subgrid [&>:last-child]:row-start-2";

/**
 * A rail card: whole cards and a small, deliberate peek of the next at every width, never a card
 * cut through its picture and name (QA-45 phones, QA-58 tablets; the owner: "the second card
 * cutting out isn't looking good"). 2 + a peek on phones (~147px at 375, a ~25px peek), 3 + a peek on tablets,
 * 4 + a peek from 1024px. --strip-gap is the rail's gap (productStrip).
 */
const railCard =
  "flex-[0_0_calc((100%-4*var(--strip-gap))/4.2)] max-[1023px]:flex-[0_0_calc((100%-3*var(--strip-gap))/3.2)] max-[767px]:flex-[0_0_calc((100%-var(--strip-gap))/2.25)]";

export const stripCard = `${productCard} ${railCard} snap-start motion-reduce:transform-none!`;

/**
 * The photo's height. With a mouse 18:19, on every laptop and desktop (owner, 2026-12-29; 9:10 and
 * 4:5 before): the square catalogue photo keeps its full size, at the tile's top, and only empty ground
 * goes; the strip left under it is for `cardFactsLine`. Touch screens keep 4:5 and
 * phones 5:7, because their Add button always stands under the bottle. This limit is for a still
 * shorter window, so the header and a whole card fit one screen; never under 18rem, a grid card's width.
 * The hover picture (`ingredients`) and the button (`cardAddSlot`), the sizes (`cardSizesSlot`)
 * and the loading shapes take the same height.
 */
export const cardPhotoShape =
  "aspect-[18/19] min-[768px]:max-h-[max(18rem,calc(100svh-17rem))] min-[768px]:[@media(hover:none)]:aspect-[4/5] max-[767px]:aspect-[5/7]";

// The design's tile: a soft gradient behind the bottle (--tile-product: the brand's
// root-tokens.css; a brand without them keeps a plain white tile). Catalogue photos are on white, so
// every photo is multiplied onto the tile, or its white square would cover the gradient.
// `overflow-clip`, not `hidden`: a grid counts a `hidden` box as 0px tall while it sizes its rows, so
// an offer card in the row opened an empty band between the photos and the names.
const mediaFrame =
  `relative isolate mb-4 w-full ${cardPhotoShape} overflow-clip ${photoCorner} bg-white bg-[image:var(--tile-product,none)] shadow-[0_6px_20px_rgba(60,40,25,0.06)]`;

/**
 * The cards' tile for a small product picture outside a card grid (the menus, search's "New in"): the
 * same gradient, never a plain white square (owner, 2026-12-17). Give it its own aspect ratio.
 */
export const productTile =
  `relative isolate block overflow-hidden ${photoCorner} bg-white bg-[image:var(--tile-product,none)] [&_img]:size-full [&_img]:object-contain [&_img]:mix-blend-multiply`;

/**
 * The cards' gradient for any other box that holds a product picture (bag and checkout lines, order
 * lines, subscription months, alerts…): every product picture on the site sits on the same tile
 * (owner, 2026-12-21: "everywhere on the swiss web we have gradient behind products"). Add it to the
 * box's own classes; its background colour stays the fallback for a brand without --tile-product, and
 * the photo is multiplied onto the tile only where the brand sets --tile-blend (the photos are on white).
 */
export const tileGround =
  "isolate bg-[image:var(--tile-product,none)] [&_img]:[mix-blend-mode:var(--tile-blend,normal)]";

/**
 * Every product photo in the account, order, tracking, returns and success pages: the product cards'
 * cream gradient tile, 8px corners, no border (owner, 2027-01-01). Callers add only the size.
 */
export const productThumb =
  `${tileGround} grid shrink-0 place-items-center overflow-hidden ${photoCorner} bg-[var(--cream-2)] text-[var(--copper)] [&_img]:size-full [&_img]:object-contain`;


export const cardMedia = `${mediaFrame} p-0`;

export const cardMediaSwap = "isolate";

// The square photo stands at the tile's top on every screen, so no empty strip is above it.
// Touch screens and phone widths show the Add to bag button on the photo all the time. The square
// catalogue photo is drawn at the top of the 4:5 tile at full width, so the free strip under it holds
// the button and the bottle shows whole, at full size (shrinking the photo made it look small).
// On phones the tile is a little taller (5:7) and the photo starts lower, so the bottle is under the
// label and the heart, not behind them; on a narrow card a little higher, clear of `cardFactsLine`.
const photoOnTop =
  "object-top max-[767px]:pt-[clamp(0.75rem,calc(28.6%-1.6rem),1.5rem)]!";

export const cardMediaLink = "block h-full w-full";

export const cardMediaLinkSwap = "relative block h-full w-full overflow-hidden";

export const cardImg = `h-full w-full object-contain p-0 mix-blend-multiply transition-transform duration-[0.6s] ease-[var(--ease,ease)] ${photoOnTop}`;

export const cardImgSwap = `relative z-[1] h-full w-full object-contain p-0 mix-blend-multiply transition-opacity duration-[0.6s] ease-[ease] will-change-[opacity] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-0 ${photoOnTop}`;

/** Card media: fill the frame and draw a lighter bottle mark than the placeholder plate. */
export const cardBottle = "aspect-auto! h-full! bg-none! after:w-[58%]! after:opacity-45!";

export const cardLink =
  `absolute inset-0 z-[1] ${photoCorner} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper`;

export const cardAddSlot = `pointer-events-none absolute top-0 left-0 ${cardPhotoShape} w-full`;

// Touch screens and phone-width windows: the button is always shown, in its hover colours (copper).
// On a phone's small card it is 34px tall (owner, 2026-12-28; 32px before); an unseen edge keeps the tap area 44px.
export const cardAddButton =
  "group/add pointer-events-none absolute bottom-[0.6rem] left-1/2 z-[5] inline-flex max-w-[calc(100%-1.75rem)] translate-x-[-50%] translate-y-2 cursor-pointer items-center justify-center gap-[0.4rem] rounded-full border border-[rgba(42,35,28,0.08)] bg-[#fffaf3] px-[1.2rem] py-[0.7rem] text-caption! font-medium! tracking-[0.055em] whitespace-nowrap text-[#2a231c]! opacity-0 shadow-[0_10px_28px_rgba(42,28,16,0.14),0_1px_2px_rgba(42,28,16,0.05)] transition-[opacity,transform,background-color,color,border-color,box-shadow] duration-[var(--dur,0.4s)] ease-[var(--ease,ease)] group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100 hover:border-copper! hover:bg-copper! hover:text-white! focus-visible:border-copper! focus-visible:bg-copper! focus-visible:text-white! aria-pressed:border-copper! aria-pressed:bg-copper! aria-pressed:text-white! min-h-11 [&_svg]:size-4 [&_svg]:shrink-0 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:bottom-3 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:px-[1.05rem] [@media(hover:none)]:py-[0.72rem] [@media(hover:none)]:opacity-100 [@media(hover:none)]:border-copper! [@media(hover:none)]:bg-copper! [@media(hover:none)]:text-white! max-[767px]:pointer-events-auto max-[767px]:bottom-2! max-[767px]:min-h-8.5 max-[767px]:gap-1 max-[767px]:translate-y-0 max-[767px]:px-4! max-[767px]:py-0! max-[767px]:opacity-100 max-[767px]:shadow-none max-[767px]:[&_svg]:size-3.5 max-[767px]:before:absolute max-[767px]:before:-inset-x-1 max-[767px]:before:-inset-y-1.5 max-[767px]:before:content-[''] max-[767px]:border-copper! max-[767px]:bg-copper! max-[767px]:text-white!";

/**
 * In the bag: - 1 + in the Add button's own place and height, always shown (not on hover only), so a
 * shopper sees on the card what the bag holds.
 */
export const cardQty =
  "pointer-events-auto absolute bottom-[0.6rem] inset-x-0 z-[5] mx-auto flex h-11 w-max max-w-[calc(100%-1rem)] items-center rounded-full bg-copper text-white shadow-[0_10px_28px_rgba(42,28,16,0.14),0_1px_2px_rgba(42,28,16,0.05)] [@media(hover:none)]:bottom-3 max-[767px]:bottom-2! max-[767px]:h-8.5 max-[767px]:shadow-none";

export const cardQtyButton =
  "relative grid size-11 max-[767px]:size-8.5 max-[767px]:[&_svg]:size-3.5 max-[767px]:before:absolute max-[767px]:before:-inset-y-1.5 max-[767px]:before:inset-x-0 max-[767px]:first:before:-start-3 max-[767px]:last:before:-end-3 max-[767px]:before:content-[''] shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-white hover:bg-copper-deep focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white [&_svg]:size-4 aria-disabled:cursor-not-allowed aria-disabled:hover:bg-transparent aria-disabled:[&_svg]:opacity-40";

export const cardQtyValue = "min-w-7 max-[767px]:min-w-5 text-center text-label max-[767px]:text-caption font-semibold tabular-nums";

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
  "bg-copper px-2 py-[0.1875rem] text-micro leading-normal font-normal whitespace-nowrap text-white max-[767px]:px-1.5 max-[767px]:py-[0.3em] max-[767px]:text-micro";

/** The square sand label of a card's photo: "New", "Best Seller" and "Out Of Stock" look the same (owner, 2026-12-28). A long one wraps inside it, never past its card. 11px, medium. */
const photoLabel =
  "m-0 text-menu [&>span]:inline-block [&>span]:max-w-full [&>span]:bg-[var(--beige)] [&>span]:px-2.5 [&>span]:py-1 [&>span]:leading-normal [&>span]:font-medium [&>span]:tracking-[0.12em] [&>span]:text-[var(--ink)] [&>span]:capitalize [&>span]:[overflow-wrap:anywhere] max-[767px]:text-micro max-[767px]:[&>span]:px-1.5 max-[767px]:[&>span]:py-[0.3em] max-[767px]:[&>span]:tracking-normal";

/** The merch label ("New", "Best seller"). */
export const cardTags = `pointer-events-none absolute top-3 z-[5] inset-s-3 ${photoLabel}`;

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

/** "★ 4.3 (12)" (CardRating), at the end of the scent's line, always whole (`cardTopLine`). */
export const cardRating =
  "flex shrink-0 items-center gap-1 text-micro leading-none font-normal whitespace-nowrap text-[var(--ink-2)]";

export const cardRatingStar = "text-body-sm leading-none text-[var(--star)]";

/** "Out of stock" on the photo. */
export const cardStockChip = photoLabel;

/**
 * The offer under a card's price ("Buy 3, 15% off"): a filled copper pill with a small tag mark
 * (QA-103, the owner approved the pill after comparing a reference grid: the offer must be seen at a
 * glance). White on copper, 6.9:1. Wraps inside the pill on narrow cards, never cut.
 * Small and regular (owner, 2026-12-28; medium since 2026-12-17): the name and price come first.
 */
export const cardOfferLine =
  "mt-1.5 mb-0 flex w-fit max-w-full items-start gap-[0.35em] rounded-full bg-copper px-2 py-[0.1875rem] text-micro leading-[1.3] font-normal text-white [&>svg]:mt-[0.18em] [&>svg]:size-[0.9em] [&>svg]:shrink-0";

/** The same offer as plain copper words (the card designs page). */
export const cardOfferPlain =
  "mt-0.5 mb-0 flex max-w-full items-start gap-1 text-micro text-copper [&>svg]:mt-[0.25em] [&>svg]:size-[0.95em] [&>svg]:shrink-0";

/**
 * The words under a card's photo: scent, name, price, then what a card may add (its bottles, an
 * offer, a note). They follow each other directly, and the block is always as tall as with a two-line
 * name: the line a short name does not need lies at the foot of the card, never between the words
 * (owner, 2026-12-26). So every card has one height, in its row and between rows. In a grid the
 * room is for one name line (`productGridGap`).
 *
 * The height is the sum of the parts, each in the size it is set in below, so it grows with the
 * shopper's text size. An addition that wraps makes its own card taller, as before.
 */
export const cardText =
  "min-h-[calc(var(--scent-line,1.125rem)+var(--name-lines,2)*var(--name-line)+0.5rem+1.125rem+var(--sizes-row,0px)+var(--offer-row,0px)+var(--note-row,0px))] [--name-line:calc(var(--text-body-sm)*1.35)] min-[768px]:[@media(hover:none)]:has-[[data-card-sizes-row]]:[--sizes-row:3.125rem] has-[[data-card-offer-line]]:[--offer-row:1.65rem] has-[[data-card-note]]:[--note-row:1.25rem]";

/** Where no card of the group names a scent or shows stars: a rail of gift sets, the chat, the gift chooser. */
export const cardTextNoScent = `${cardText} [--scent-line:0px]`;

/**
 * The line above the name: the scent's families, and the stars at its end (owner, 2026-12-29; the
 * stars had a line of their own under the name). Stars without a family stand at the start, on
 * a line as tall as with one. The
 * families give way ("…") where both do not fit; the name, the stars and the price never do.
 */
export const cardTopLine = "m-0 flex min-h-[calc(var(--text-caption)*1.5)] min-w-0 items-center justify-between gap-1.5";

/**
 * The scent's main families above the name, small and copper, always on one line. Laptops name two
 * ("Oriental Floral · Woody"), phones the first alone (`cardScentMore`): two often did not fit there on
 * one line, and an empty second line stood under every card that had one. Letters closer on phones, so
 * more families fit beside the stars.
 */
export const cardScent =
  "m-0 line-clamp-1 min-w-0 text-caption leading-normal tracking-[0.08em] max-[767px]:tracking-[0.02em] text-copper capitalize";

export const cardScentMore = "max-[767px]:hidden";

/** 14px everywhere (owner, 2026-12-29; 15px on phones before); the menus use 12px (MenuProductCard). At most two lines; `cardText` keeps the room for the second one. */
export const cardName =
  "my-1 font-[family-name:var(--font-display)] text-body-sm leading-[1.35] font-medium text-[var(--ink,#241f1b)] line-clamp-2";

export const cardPrice = "text-caption font-semibold text-[var(--copper,#8c4435)]";

/**
 * The scent's bottles. With a mouse: on hover (or keyboard focus), over the foot of the photo, just
 * above the Add button, so the card keeps its height (it lies on the photo's own box, as cardAddSlot).
 * Tablets have no hover: always shown, in a row under the price. Phones have `cardFactsLine` instead.
 */
export const cardSizesSlot =
  "pointer-events-none absolute inset-x-0 top-0 z-[5] flex aspect-[18/19] min-[768px]:max-h-[max(18rem,calc(100svh-17rem))] items-end px-1 pb-[4rem] opacity-0 transition-opacity duration-[var(--dur,0.4s)] group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:static [@media(hover:none)]:mt-1.5 [@media(hover:none)]:aspect-auto [@media(hover:none)]:h-11 [@media(hover:none)]:p-0 [@media(hover:none)]:opacity-100 max-[767px]:hidden";

/** Centred over the photo; more bottles than fit go on a second line, never cut. Tablets: one line that scrolls, so the card keeps its height. */
export const cardSizes =
  "relative mx-auto flex max-w-full flex-wrap justify-center gap-1 group-hover:pointer-events-auto group-focus-within:pointer-events-auto [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:mx-0 [@media(hover:none)]:flex-nowrap [@media(hover:none)]:justify-start [@media(hover:none)]:overflow-x-auto [@media(hover:none)]:[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

/** One bottle: its size, and its price under it, both 10px as the phones' line (owner, 2026-12-29). */
export const cardSize =
  "flex h-11 shrink-0 cursor-pointer flex-col items-center justify-center rounded-[0.625rem] border border-[var(--line)] bg-white px-1 text-micro leading-[1.3] whitespace-nowrap text-[var(--ink)] hover:border-copper focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper aria-pressed:border-copper aria-pressed:shadow-[inset_0_0_0_1px_var(--copper)]";

export const cardSizePrice = "font-semibold text-copper";

/**
 * The photo's own box, for the line of facts and the phones' panel of sizes. Phones: always, above the
 * Add button. With a mouse (owner, 2026-12-29): at the photo's foot, and it gives way to the sizes and
 * the Add button on hover, on keyboard focus and while the card holds the bag's - 1 +. Not on tablets,
 * where the button always stands in that place and the sizes have their own row.
 */
export const cardFactsBox = `pointer-events-none absolute inset-x-0 top-0 z-[5] ${cardPhotoShape} w-full min-[768px]:[@media(hover:none)]:hidden min-[768px]:transition-opacity min-[768px]:duration-[var(--dur,0.4s)] min-[768px]:group-hover:opacity-0 min-[768px]:group-focus-within:opacity-0 min-[768px]:group-has-[[data-card-qty]]:opacity-0`;

/** "EDP · Unisex · 75ML", 10px (owner, 2026-12-29), 7px above the button (8px from the foot, 34px tall). */
export const cardFactsLine =
  "absolute inset-x-1 bottom-12.25 m-0 flex justify-center whitespace-pre text-center text-micro leading-[1.3] text-[var(--ink-2)] max-[374px]:inset-x-0 max-[374px]:bottom-11.75 max-[374px]:tracking-tight min-[768px]:bottom-2.5";

/** The type and who it is for give way ("…") on the narrowest phones; the size never does. */
export const cardFactsWords = "min-w-0 truncate whitespace-pre";

/** Laptops: the size as a plain word; their sizes to choose show on hover (`cardSizesSlot`). */
export const cardFactsSizeWord = "hidden shrink-0 font-medium text-[var(--ink)] min-[768px]:inline";

/** "75ML ▾", phones. The word is small; the area to press reaches past it (`before`), not into the button. */
export const cardFactsSize =
  "pointer-events-auto relative inline-flex min-[768px]:hidden shrink-0 cursor-pointer items-center gap-0.5 border-0 bg-transparent p-0 [font:inherit] font-medium! whitespace-nowrap text-[var(--ink)] before:absolute before:-inset-x-2 before:-top-6 before:-bottom-1 before:content-[''] focus-visible:outline-2 focus-visible:outline-copper";

/** Every size with its price, only as tall as its rows, so the bottle stays in view above it. */
export const cardSizePanel =
  "pointer-events-auto absolute inset-x-0 bottom-0 z-[8] flex max-h-full flex-col rounded-t-[16px] rounded-b-[8px] bg-[var(--cream-2)] px-1.5 pt-1.5 pb-2 text-start shadow-[0_-8px_24px_rgba(0,0,0,0.1)] transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none starting:translate-y-6 starting:opacity-0";

export const cardSizePanelHead = "flex items-center justify-between ps-2.5 text-caption text-[var(--ink-2)]";

export const cardSizePanelClose =
  "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-[var(--ink)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper";

export const cardSizePanelRow =
  "flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] border-0 bg-transparent px-2.5 py-0 text-caption text-[var(--ink)] aria-pressed:bg-white aria-pressed:font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper max-[374px]:gap-1 max-[374px]:px-1.5 max-[374px]:tracking-tight";

/** "75ML", and "EDP" under it when the bottles are of different types: side by side they broke into two lines. */
export const cardSizePanelName = "flex flex-col items-start leading-[1.25] whitespace-nowrap";

export const cardSizePanelType = "text-menu font-normal text-[var(--ink-2)]";

/** The price the shopper pays; the card's own price line has the was-price. */
export const cardSizePanelPrice =
  "[&_*]:font-medium! [&_[data-markdown]]:contents [&_[data-promo-price-pair]]:contents [&_s]:hidden";

export const cardNote = "mt-[2px] text-caption text-[var(--ink-2,#5b5148)]";

export const productStrip =
  "m-0 flex list-none items-stretch [--strip-gap:0.75rem] max-[767px]:[--strip-gap:0.5rem] gap-[var(--strip-gap)] overflow-x-auto p-0 [scrollbar-width:none] snap-x snap-mandatory [scroll-padding-inline:0] rtl:[direction:rtl] [&::-webkit-scrollbar]:hidden";

/**
 * An offer as a diagonal ribbon across the photo's top corner (admin "On product cards: a diagonal
 * ribbon"; owner, 2027-01-01). Mirrored in right-to-left pages.
 */
const ribbonBase =
  "pointer-events-none absolute z-[3] bg-copper py-1 text-center text-caption leading-tight font-medium text-white shadow-[0_2px_6px_rgba(36,31,27,0.18)]";
export const cardRibbon = `${ribbonBase} top-[18px] -start-[46px] w-[168px] -rotate-45 rtl:rotate-45`;
/**
 * The ribbon in the other top corner (admin "Corner: top right"): further along its diagonal, so it
 * passes below the wishlist heart that sits in that corner instead of under it.
 */
export const cardRibbonEnd = `${ribbonBase} top-[56px] -end-[60px] w-[220px] rotate-45 rtl:-rotate-45`;

/** An offer tag in the other top corner, under the wishlist heart (admin "Corner: top right"). */
export const cardOfferTagEnd =
  "pointer-events-none absolute top-[3.5rem] inset-e-3 z-[5] flex flex-col items-end [&_p]:static";
