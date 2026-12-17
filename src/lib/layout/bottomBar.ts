/**
 * Floating buttons (the shopping assistant launcher) sit above any bar pinned to the bottom of the
 * screen. A pinned bar reports its height here; the floating elements read the CSS variable
 * `--sa-bottom-bar` (0 when nothing is pinned), so neither has to know about the other.
 *
 * The order from the bottom up (QA-108): the page's pinned bar (the bag's checkout bar, an offer
 * page's bar), then an on-site campaign bar shown along the bottom (it sits at `--sa-bottom-bar`
 * and reports its own height as `--sa-campaign-bar`), then a card that asks without blocking the
 * page (the cookie banner, the country prompt: `--sa-bottom-card`), then the floating buttons,
 * which clear all three (owner 2026-12-12: the chat button covered the prompt's "Stay" button).
 */
const VARIABLE = "--sa-bottom-bar";
const CAMPAIGN_VARIABLE = "--sa-campaign-bar";
const CARD_VARIABLE = "--sa-bottom-card";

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

/**
 * A card that asks without blocking the page reports how much of the bottom of the screen it takes
 * (its height plus its gap), or 0 when it closes. Several at once (the cookie banner and the
 * country prompt) each report under their own key; the floating buttons clear the tallest.
 */
const cards = new Map<string, number>();
export function setBottomCardHeight(key: string, px: number): void {
  if (typeof document === "undefined") return;
  if (px > 0) cards.set(key, Math.ceil(px));
  else cards.delete(key);
  const tallest = Math.max(0, ...cards.values());
  const root = document.documentElement;
  if (tallest > 0) root.style.setProperty(CARD_VARIABLE, `${tallest}px`);
  else root.style.removeProperty(CARD_VARIABLE);
}

/** For CSS: where a campaign bar along the bottom sits, just above the pinned bar. */
export const ON_BOTTOM_BAR = `var(${VARIABLE}, 0px)`;

/** For CSS: where a card that asks without blocking sits: above the pinned bar and a campaign bar. */
export const ON_BOTTOM_BARS = (base: string) =>
  `calc(${base} + var(${VARIABLE}, 0px) + var(${CAMPAIGN_VARIABLE}, 0px))`;

/** For CSS: a bottom offset that clears the pinned bar, a campaign bar and a card asking on them. */
export const ABOVE_BOTTOM_BAR = (base: string) =>
  `calc(${base} + var(${VARIABLE}, 0px) + var(${CAMPAIGN_VARIABLE}, 0px) + var(${CARD_VARIABLE}, 0px))`;

/**
 * The room the floating buttons (the shopping assistant launcher) take at the bottom of the screen,
 * reported by the launcher while it shows (J-UX5). The page reserves it once, at its end
 * ({@link FloatingButtonSpace} in each site footer), so the last thing on a page can always be
 * scrolled clear of the button; no card adds a margin of its own for it.
 */
const FLOATING_VARIABLE = "--sa-floating-space";

/** Sets (or clears, with 0) the room the floating buttons take above the bottom of the screen. */
export function setFloatingButtonSpace(px: number): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (px > 0) root.style.setProperty(FLOATING_VARIABLE, `${Math.ceil(px)}px`);
  else root.style.removeProperty(FLOATING_VARIABLE);
}

/**
 * For CSS: the room to keep free at the end of a page: the floating buttons' own room on top of
 * whatever sits below them (a pinned bar, a campaign bar, a card that asks), the same sum the
 * button uses to place itself. 0 when nothing floats at the bottom.
 */
export const FLOATING_SPACE = ABOVE_BOTTOM_BAR(`var(${FLOATING_VARIABLE}, 0px)`);
