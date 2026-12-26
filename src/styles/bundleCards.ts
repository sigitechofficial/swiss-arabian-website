import { photoCorner } from "./productCard";
import { pillSolid } from "./siteChrome";

/** The homepage's bundle cards (`LandingBundleCards`): a big photo with its name, price and button. */
export const bundleCard = `group/bundle relative flex min-w-0 snap-start flex-col overflow-hidden ${photoCorner} bg-white`;

/**
 * The photo's height: what the screen leaves under the site's header once the section's heading,
 * the card's words and the gift sets button have their room, so the whole section is seen at once.
 */
const photoHeight =
  "h-[clamp(15rem,100svh-var(--site-header-h,9.25rem)-14.5rem,32rem)] max-[767px]:h-[clamp(13rem,100svh-var(--site-header-h,6.125rem)-20.75rem,24rem)]";

/**
 * Laptops: above the words, a photo that fits the screen would be a strip that cuts the bottles, so
 * it stands whole beside them. Taller screens and tablets have the room for it above.
 */
const laptopCard = "[@media(min-width:1024px)_and_(max-height:959px)]:flex-row";
const laptopPhoto = "[@media(min-width:1024px)_and_(max-height:959px)]:aspect-square [@media(min-width:1024px)_and_(max-height:959px)]:h-auto [@media(min-width:1024px)_and_(max-height:959px)]:w-1/2 [@media(min-width:1024px)_and_(max-height:959px)]:shrink-0";

/**
 * How many bundles there are decides the card's shape: one lies beside its photo, two or three fill
 * the row, more leave a peek of the next. Phones always show 80% of a card and a peek of the next.
 */
export function bundleRowShape(count: number): { card: string; media: string } {
  if (count === 1) {
    return {
      card: "flex-[0_0_100%] min-[768px]:flex-row min-[768px]:[&>div]:justify-center min-[768px]:[&>div]:p-10",
      media: `${photoHeight} min-[768px]:w-1/2 min-[768px]:shrink-0`,
    };
  }
  const phone = "max-[767px]:flex-[0_0_80%]";
  const media = `${photoHeight} ${laptopPhoto}`;
  if (count === 2) {
    return { card: `flex-[0_0_calc((100%-var(--strip-gap))/2)] ${phone} ${laptopCard}`, media };
  }
  const peek = "flex-[0_0_calc((100%-2*var(--strip-gap))/2.4)]";
  // Three fit whole where the screen is wide and tall enough for them.
  const three = count === 3 ? "[@media(min-width:1024px)_and_(min-height:960px)]:flex-[0_0_calc((100%-2*var(--strip-gap))/3)]" : "";
  return { card: `${peek} ${three} ${phone} ${laptopCard}`, media };
}

export const bundleCardMedia = "relative block overflow-hidden";

export const bundleCardPhoto =
  "absolute inset-0 size-full object-cover object-[center_60%] transition-transform duration-700 ease-[ease] motion-reduce:transition-none [@media(hover:hover)]:group-hover/bundle:scale-[1.03]";

export const bundleCardSaving =
  "absolute start-3 top-3 rounded-full bg-white px-3 py-1.5 text-label font-semibold text-copper";

export const bundleCardBody = "flex min-w-0 flex-1 flex-col gap-1 px-5 py-4 max-[767px]:p-4";

export const bundleCardName = "m-0! text-title! leading-[1.25] font-semibold max-[767px]:text-body-lg!";

/** The link covers the whole card, so the card is one tap target with the bundle's name. */
export const bundleCardLink =
  "text-inherit no-underline after:absolute after:inset-0 after:z-[1] after:rounded-[8px] after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-copper";

/** A text not translated yet keeps its own reading direction, on the side of the page's. */
export const bundleCardText = "m-0 [text-align:-webkit-match-parent] [text-align:match-parent] line-clamp-1 text-body-sm text-[var(--ink-2)] [@media(min-width:1024px)_and_(max-height:959px)]:line-clamp-4";

export const bundleCardPrice =
  "mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pt-3 text-title-sm font-semibold text-copper [&_s]:text-body-sm max-[767px]:flex-col max-[767px]:items-stretch";

export const bundleCardCta = `${pillSolid} whitespace-nowrap group-hover/bundle:border-copper-deep group-hover/bundle:bg-copper-deep`;

export const bundleGiftSets = "mt-4 flex justify-center min-[768px]:hidden";

/** The shelf layout's choice between all sets, bundles and gift sets. */
export const bundleTabs = "mt-3 flex flex-wrap gap-2";

export const bundleTab =
  "min-h-11 cursor-pointer rounded-full border border-[var(--line)] bg-transparent px-4 text-label font-semibold text-[var(--ink)] capitalize transition-colors duration-300 hover:border-copper aria-pressed:border-copper aria-pressed:bg-copper aria-pressed:text-white";
