/**
 * Arrow scrolling for horizontal strips (home rails, the reel), in either reading direction.
 *
 * On right-to-left pages a strip starts at its right edge and its later items lie to the left:
 * the browser counts `scrollLeft` from 0 down to minus the overflow. Scrolling by a fixed
 * positive amount for "next" therefore did nothing on Arabic pages (the strip was already at
 * its start) and "previous" moved forward (UAE-G872).
 */

/** True when the element lays out right to left. */
export function isRightToLeft(element: Element): boolean {
  return getComputedStyle(element).direction === "rtl";
}

function smoothOrInstant(): ScrollBehavior {
  const reduce =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;
  return reduce ? "instant" : "smooth";
}

/**
 * Scrolls `strip` by `step` pixels towards its later items (`1`) or its earlier ones (`-1`).
 * The browser stops it at either end.
 */
export function scrollStrip(strip: HTMLElement | null, direction: 1 | -1, step: number): void {
  if (!strip) return;
  const towardsLater = isRightToLeft(strip) ? -1 : 1;
  strip.scrollBy({ left: direction * step * towardsLater, behavior: smoothOrInstant() });
}

/**
 * The `scrollLeft` that puts `item`'s centre at `strip`'s centre. Measured on screen, so it is the
 * same in both reading directions (a right-to-left strip's `scrollLeft` is negative).
 */
export function centredScrollLeft(strip: HTMLElement, item: HTMLElement): number {
  const box = strip.getBoundingClientRect();
  const card = item.getBoundingClientRect();
  return strip.scrollLeft + (card.left + card.width / 2) - (box.left + box.width / 2);
}
