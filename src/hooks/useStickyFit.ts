"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * The `top` of a sticky column (owner screenshots, 2026-12-11: the checkout summary's totals spilled
 * below its card when promo code and gift card were open). A column that fits the window sticks at
 * `gap` from the top. A taller one sticks by its bottom (top = window height - its height - gap), so
 * its end (the total) stays in view while its top scrolls away. Only from `minWidth` up; below it the
 * column is not sticky and this returns undefined.
 */
export function useStickyFit(
  ref: RefObject<HTMLElement | null>,
  { gap = 24, minWidth = 861 }: { gap?: number; minWidth?: number } = {},
): number | undefined {
  const [top, setTop] = useState<number | undefined>(undefined);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof window === "undefined") return;
    const measure = () => {
      if (window.innerWidth < minWidth) {
        setTop(undefined);
        return;
      }
      setTop(Math.min(gap, window.innerHeight - element.offsetHeight - gap));
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [ref, gap, minWidth]);
  return top;
}
