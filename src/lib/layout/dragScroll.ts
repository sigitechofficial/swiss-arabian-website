"use client";

import { useCallback, useRef, type RefCallback, type RefObject } from "react";
import { isRightToLeft } from "./stripScroll";

/** A press that moves less than this is a click. */
const DRAG_FROM_PX = 6;
/** Longer than the browser's own smooth scroll, for browsers without `scrollend`. */
const SETTLE_MS = 700;

/** How far to scroll so the card nearest the strip's starting edge lines up with it. */
function toNearestCard(strip: HTMLElement): number {
  const rtl = isRightToLeft(strip);
  const style = getComputedStyle(strip);
  const inset = Number.parseFloat(rtl ? style.paddingRight : style.paddingLeft) || 0;
  const box = strip.getBoundingClientRect();
  const edge = rtl ? box.right - inset : box.left + inset;
  let nearest = Number.POSITIVE_INFINITY;
  for (const card of strip.children) {
    const rect = card.getBoundingClientRect();
    const by = (rtl ? rect.right : rect.left) - edge;
    if (Math.abs(by) < Math.abs(nearest)) nearest = by;
  }
  return Number.isFinite(nearest) ? nearest : 0;
}

/**
 * Lets a mouse drag a horizontal strip, as a finger already does. Touch and pen keep the browser's
 * own scrolling. A drag never opens the card it started on, and the strip then settles on a card.
 * Returns what undoes it.
 */
export function dragToScroll(strip: HTMLElement): () => void {
  let pointer: number | null = null;
  let startX = 0;
  let startLeft = 0;
  let dragging = false;
  let swallowClick = false;
  let settle: ReturnType<typeof setTimeout> | undefined;

  const snapAgain = () => {
    clearTimeout(settle);
    strip.removeEventListener("scrollend", snapAgain);
    strip.style.scrollSnapType = "";
  };

  const down = (event: PointerEvent) => {
    swallowClick = false;
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    if (strip.scrollWidth <= strip.clientWidth) return;
    pointer = event.pointerId;
    startX = event.clientX;
    startLeft = strip.scrollLeft;
  };

  const move = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    const by = event.clientX - startX;
    if (!dragging) {
      if (Math.abs(by) < DRAG_FROM_PX) return;
      dragging = true;
      snapAgain();
      // Snapping would pull the strip back to a card while it is being dragged.
      strip.style.scrollSnapType = "none";
      strip.style.cursor = "grabbing";
      strip.style.userSelect = "none";
    }
    strip.scrollLeft = startLeft - by;
  };

  const up = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    if (!dragging) return;
    dragging = false;
    swallowClick = true;
    strip.style.cursor = "";
    strip.style.userSelect = "";
    const by = toNearestCard(strip);
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    strip.addEventListener("scrollend", snapAgain);
    settle = setTimeout(snapAgain, SETTLE_MS);
    strip.scrollBy({ left: by, behavior: still ? "instant" : "smooth" });
  };

  const click = (event: MouseEvent) => {
    if (!swallowClick) return;
    swallowClick = false;
    event.preventDefault();
    event.stopPropagation();
  };

  // The browser's own dragging of a link or picture would take the pointer away.
  const noNativeDrag = (event: DragEvent) => event.preventDefault();

  strip.addEventListener("pointerdown", down);
  strip.addEventListener("click", click, true);
  strip.addEventListener("dragstart", noNativeDrag);
  // On the window: the drag goes on, and ends, outside the strip too.
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  return () => {
    snapAgain();
    strip.removeEventListener("pointerdown", down);
    strip.removeEventListener("click", click, true);
    strip.removeEventListener("dragstart", noNativeDrag);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
  };
}

/** A strip's ref to read, and the callback to put on the element, which also makes it draggable. */
export function useDragStrip<T extends HTMLElement>(): [RefObject<T | null>, RefCallback<T>] {
  const strip = useRef<T | null>(null);
  const attach = useCallback((element: T | null) => {
    strip.current = element;
    if (!element) return undefined;
    const stop = dragToScroll(element);
    return () => {
      stop();
      strip.current = null;
    };
  }, []);
  return [strip, attach];
}
