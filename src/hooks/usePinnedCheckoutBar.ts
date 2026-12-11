"use client";

import { useEffect, useState, type RefObject } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { setPinnedBottomBarHeight } from "@/lib/layout/bottomBar";

/**
 * When a bag page's total + Checkout bar should be pinned to the bottom of the screen: the columns
 * are stacked (`stackedQuery`, the brand's own breakpoint), the summary's own Checkout button is out
 * of view (so only one is ever on screen), and there is a total or a bag update in progress (the
 * bar stays through an update instead of blinking). It reports the bar's height, so the chat button
 * sits above it. The same rule as Swiss Arabian's CartStickyCheckout (C89); a brand draws its own bar.
 */
export function usePinnedCheckoutBar({
  stackedQuery,
  summaryButtonRef,
  ready,
  barHeight,
}: {
  stackedQuery: string;
  summaryButtonRef: RefObject<HTMLElement | null>;
  /** a total is known (or being updated) and the bag can be paid in a currency */
  ready: boolean;
  /** the bar's height in px, for the floating buttons */
  barHeight: number;
}): boolean {
  const stacked = useMediaQuery(stackedQuery);
  const [buttonInView, setButtonInView] = useState(true);

  // Watched again once the page is ready: a page that first draws a loading state has no button
  // yet, so a watch set up only on mount never saw it (the bar never showed).
  useEffect(() => {
    const target = summaryButtonRef.current;
    if (!ready || !target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setButtonInView(entry?.isIntersecting ?? true));
    observer.observe(target);
    return () => observer.disconnect();
  }, [summaryButtonRef, ready]);

  const shown = stacked && !buttonInView && ready;
  useEffect(() => {
    setPinnedBottomBarHeight(shown ? barHeight : 0);
    return () => setPinnedBottomBarHeight(0);
  }, [shown, barHeight]);
  return shown;
}
