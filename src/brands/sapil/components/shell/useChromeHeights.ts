"use client";

import { useLayoutEffect, type RefObject } from "react";

/**
 * Writes the heights of Sapil's page top onto <html>, so a section can fill exactly the screen that is
 * left (the hero) or stay small enough to be seen whole (product cards), on any screen and zoom:
 *   --sapil-top-h     everything above <main> at the top of the page (announcement, header, shop-by row)
 *   --sapil-sticky-h  the header that stays on screen while scrolling
 * Measured, not assumed: the rows change height with the market (no announcement, no shop-by row), the
 * width and the shopper's text size. Before the first measure, CSS falls back to the desktop values.
 */
export function useChromeHeights(mainRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const root = document.documentElement;
    const measure = () => {
      const header = document.querySelector<HTMLElement>("[data-sapil-header]");
      // The rows above <main> are its earlier siblings; their heights, not main's position, so a
      // scrolled page measures the same as one at the top.
      let top = 0;
      for (let el = main.previousElementSibling; el; el = el.previousElementSibling) {
        // In-flow rows only: the skip link and the phone menu are taken out of the flow.
        const position = getComputedStyle(el).position;
        if (position === "fixed" || position === "absolute") continue;
        top += el.getBoundingClientRect().height;
      }
      root.style.setProperty("--sapil-top-h", `${Math.round(top)}px`);
      root.style.setProperty("--sapil-sticky-h", `${Math.round(header?.getBoundingClientRect().height ?? 0)}px`);
    };
    measure();
    // No ResizeObserver (old browsers, tests): the first measure and the CSS fallbacks stand.
    if (typeof ResizeObserver === "undefined") return () => {
      root.style.removeProperty("--sapil-top-h");
      root.style.removeProperty("--sapil-sticky-h");
    };
    const observer = new ResizeObserver(measure);
    for (let el = main.previousElementSibling; el; el = el.previousElementSibling) observer.observe(el);
    // A row that appears later (the announcement once its text loads) is a new sibling.
    const added = new MutationObserver(() => {
      observer.disconnect();
      for (let el = main.previousElementSibling; el; el = el.previousElementSibling) observer.observe(el);
      measure();
    });
    if (main.parentElement) added.observe(main.parentElement, { childList: true });
    return () => {
      observer.disconnect();
      added.disconnect();
      root.style.removeProperty("--sapil-top-h");
      root.style.removeProperty("--sapil-sticky-h");
    };
  }, [mainRef]);
}
