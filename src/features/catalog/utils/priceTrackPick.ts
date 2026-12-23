/**
 * A click or tap on the price bar (not on a handle) moves the nearer handle there (owner, 2026-12-21):
 * shoppers expected the bar to answer a touch, not only a drag of its small dots.
 */

/** Half of the handle's width (16 px): a range input's handle centre runs from this far in to this far from the end. */
export const PRICE_THUMB_HALF = 8;

/** The price under a pointer at `x` on a bar `left`..`left + width` (right to left when `rtl`), whole units. */
export function priceAtPoint(
  x: number,
  bar: { left: number; width: number },
  floor: number,
  ceil: number,
  rtl: boolean,
): number {
  const usable = bar.width - PRICE_THUMB_HALF * 2;
  if (usable <= 0 || ceil <= floor) return floor;
  const fromStart = rtl ? bar.left + bar.width - x : x - bar.left;
  const ratio = Math.min(1, Math.max(0, (fromStart - PRICE_THUMB_HALF) / usable));
  return Math.round(floor + ratio * (ceil - floor));
}

/** Which handle a press at `price` takes: the nearer one; between them at equal distance, or both on one spot, by side. */
export function nearerHandle(price: number, min: number, max: number): "min" | "max" {
  if (price <= min) return "min";
  if (price >= max) return "max";
  return price - min <= max - price ? "min" : "max";
}
