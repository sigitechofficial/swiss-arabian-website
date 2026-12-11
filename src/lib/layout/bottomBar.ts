/**
 * Floating buttons (the shopping assistant launcher) sit above any bar pinned to the bottom of the
 * screen. A pinned bar reports its height here; the floating elements read the CSS variable
 * `--sa-bottom-bar` (0 when nothing is pinned), so neither has to know about the other.
 *
 * The order from the bottom up (QA-108): the page's pinned bar (the bag's checkout bar, an offer
 * page's bar), then an on-site campaign bar shown along the bottom (it sits at `--sa-bottom-bar`
 * and reports its own height as `--sa-campaign-bar`), then the floating buttons, which clear both.
 */
const VARIABLE = "--sa-bottom-bar";
const CAMPAIGN_VARIABLE = "--sa-campaign-bar";

/** Sets (or clears, with 0) the height of the bar pinned to the bottom of the screen, in pixels. */
export function setPinnedBottomBarHeight(px: number): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (px > 0) root.style.setProperty(VARIABLE, `${Math.ceil(px)}px`);
  else root.style.removeProperty(VARIABLE);
}

/**
 * Sets (or clears, with 0) the height of an on-site campaign bar shown along the bottom, which
 * sits on top of the pinned bar, in pixels.
 */
export function setCampaignBottomBarHeight(px: number): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (px > 0) root.style.setProperty(CAMPAIGN_VARIABLE, `${Math.ceil(px)}px`);
  else root.style.removeProperty(CAMPAIGN_VARIABLE);
}

/** For CSS: where a campaign bar along the bottom sits, just above the pinned bar. */
export const ON_BOTTOM_BAR = `var(${VARIABLE}, 0px)`;

/** For CSS: a bottom offset that clears the pinned bar and a campaign bar on it. */
export const ABOVE_BOTTOM_BAR = (base: string) =>
  `calc(${base} + var(${VARIABLE}, 0px) + var(${CAMPAIGN_VARIABLE}, 0px))`;
