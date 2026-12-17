import { FLOATING_SPACE } from "@/lib/layout/bottomBar";

/**
 * The page's reserved room for the floating buttons, at its very end (J-UX5): the last line of a
 * page scrolls clear of the shopping assistant's button. Its height is what the button reports
 * (0 when it is not shown), so a page without the button keeps no gap.
 */
export function FloatingButtonSpace() {
  return <div aria-hidden="true" data-floating-space style={{ height: FLOATING_SPACE }} />;
}
