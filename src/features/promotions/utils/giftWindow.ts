import type { ContentModalSize } from "@/components/ui/ContentModal";

/**
 * How wide the free-gift window is for its number of gifts, for every brand (owner, 2026-12-23: two
 * gifts sat in a window made for four, half of it empty). Each width fits its row of tiles exactly;
 * from four gifts on the window is full size and they wrap.
 */
export function giftWindowSize(gifts: number): ContentModalSize {
  if (gifts <= 1) return "sm";
  if (gifts === 2) return "md";
  if (gifts === 3) return "ml";
  return "lg";
}

/** The columns: as many 200px tiles as fit, two on phones; one gift stands alone in the middle. */
export function giftGridColumns(gifts: number): string {
  return gifts <= 1
    ? "mx-auto w-full max-w-[240px] grid-cols-1"
    : "grid-cols-[repeat(auto-fill,minmax(200px,1fr))] max-[599px]:grid-cols-2";
}
