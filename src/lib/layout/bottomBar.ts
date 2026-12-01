/**
 * Floating buttons (the shopping assistant launcher) sit above any bar pinned to the bottom of the
 * screen. A pinned bar reports its height here; the floating elements read the CSS variable
 * `--sa-bottom-bar` (0 when nothing is pinned), so neither has to know about the other.
 */
const VARIABLE = "--sa-bottom-bar";

/** Sets (or clears, with 0) the height of the bar pinned to the bottom of the screen, in pixels. */
export function setPinnedBottomBarHeight(px: number): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (px > 0) root.style.setProperty(VARIABLE, `${Math.ceil(px)}px`);
  else root.style.removeProperty(VARIABLE);
}

/** For CSS: a bottom offset that clears the pinned bar. */
export const ABOVE_BOTTOM_BAR = (base: string) => `calc(${base} + var(${VARIABLE}, 0px))`;
