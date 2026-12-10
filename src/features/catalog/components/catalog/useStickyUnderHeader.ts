"use client";

import { useEffect, useRef } from "react";

/**
 * Keeps `--listing-sticky-top` on the element equal to the site header's bottom edge, so a
 * `sticky` bar sits right under the header (UAE C87). The header is fixed and changes height as
 * the page scrolls (the top bar slides away, it condenses), so the edge is read from the header
 * itself: on scroll (once per frame), when the header resizes or its state attributes change, and
 * when its transition ends. `--site-header-h` is not used: it holds the expanded height only.
 */
export function useStickyUnderHeader<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    const header = document.querySelector<HTMLElement>("[data-navbar]") ?? document.querySelector("header");
    if (!element || !header) return;

    let frame = 0;
    let last = -1;
    const update = () => {
      frame = 0;
      const bottom = Math.max(0, Math.round(header.getBoundingClientRect().bottom));
      if (bottom === last) return;
      last = bottom;
      element.style.setProperty("--listing-sticky-top", `${bottom}px`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    header.addEventListener("transitionend", schedule);
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    resize?.observe(header);
    const attributes =
      typeof MutationObserver === "undefined" ? null : new MutationObserver(schedule);
    attributes?.observe(header, { attributes: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      header.removeEventListener("transitionend", schedule);
      resize?.disconnect();
      attributes?.disconnect();
    };
  }, []);

  return ref;
}
