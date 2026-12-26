"use client";

import { useEffect, useRef } from "react";

/** The header has come to rest once its edge is the same for this many frames. */
const STILL_FRAMES = 12;

/**
 * How far the header is slid, in px. Tailwind's `-translate-y-*` sets `translate`, which a browser
 * gives as "0px -40px", "0px -100%" or, on the way between them, "0px calc(-60% + 0px)".
 */
export function slideY(translate: string | undefined, height: number): number {
  const y = translate?.replace(/^\S+\s*/, "") ?? "";
  let sum = 0;
  for (const [, sign, size, unit] of y.matchAll(/([+-]?)\s*(\d*\.?\d+(?:e[+-]?\d+)?)(px|%)/gi)) {
    sum += (sign === "-" ? -1 : 1) * Number(size) * (unit === "%" ? height / 100 : 1);
  }
  return sum;
}

/** The site header on the page now. */
export function siteHeader(): HTMLElement | null {
  return document.querySelector<HTMLElement>("[data-navbar]") ?? document.querySelector("header");
}

/** The header's bottom edge, counted from where it is pinned: its height and its slide. */
export function headerBottom(header: HTMLElement): number {
  const { height } = header.getBoundingClientRect();
  return Math.max(0, Math.round(height + slideY(getComputedStyle(header).translate, height)));
}

/**
 * Keeps `--listing-sticky-top` on the element equal to the site header's bottom edge, so a
 * `sticky` bar sits right under the header (UAE C87). The header is fixed and changes height as
 * the page scrolls (the top bar slides away, it condenses), so the edge is read from the header
 * itself: on scroll (once per frame), when the header resizes or its state attributes change, and
 * on every frame of its slide. `--site-header-h` is not used: it holds the expanded height only.
 *
 * The edge is counted from where the header is pinned (its height and its slide), not from the
 * screen. iPhone Safari can leave the screen 40px below the place both are pinned to; the header's
 * place on the screen has those 40px in it, and as a sticky top they were taken off a second time,
 * so the bar went behind the header (owner, 2026-12-26).
 */
export function useStickyUnderHeader<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    let header: HTMLElement | null = null;
    let frame = 0;
    let still = 0;
    let last = -1;
    const update = () => {
      watchHeader();
      if (!header) return false;
      const bottom = headerBottom(header);
      if (bottom === last) return false;
      last = bottom;
      element.style.setProperty("--listing-sticky-top", `${bottom}px`);
      return true;
    };
    // Every frame until the header rests: read only at the end of its slide, the bar jumped to its
    // place. Not from "transitionrun" to "transitionend": Chrome also sends an end as a slide starts.
    const follow = () => {
      still = update() ? 0 : still + 1;
      frame = still < STILL_FRAMES ? requestAnimationFrame(follow) : 0;
    };
    const schedule = () => {
      still = 0;
      if (!frame) frame = requestAnimationFrame(follow);
    };

    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    const attributes = typeof MutationObserver === "undefined" ? null : new MutationObserver(schedule);
    const slideEvents = ["transitionstart", "transitionend", "transitioncancel"] as const;
    const leaveHeader = () => {
      slideEvents.forEach((name) => header?.removeEventListener(name, schedule));
      resize?.disconnect();
      attributes?.disconnect();
    };
    // The header on the page now. If a new one takes its place while the bar stays, the old one
    // measures 0, and the bar would stand at the top of the screen, behind the new header.
    const watchHeader = () => {
      if (header?.isConnected) return;
      leaveHeader();
      header = siteHeader();
      if (!header) return;
      slideEvents.forEach((name) => header?.addEventListener(name, schedule));
      resize?.observe(header);
      attributes?.observe(header, { attributes: true });
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      leaveHeader();
    };
  }, []);

  return ref;
}
