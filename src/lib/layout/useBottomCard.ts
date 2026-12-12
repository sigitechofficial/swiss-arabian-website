"use client";

import { useEffect, type RefObject } from "react";
import { setBottomCardHeight } from "./bottomBar";

/**
 * While `active`, the element reports the room it takes at the bottom of the screen (from its top to
 * the bottom edge) as a card that asks without blocking (`--sa-bottom-card`): the floating buttons
 * then sit above it, never over its actions (owner 2026-12-12). Cleared when it goes.
 */
export function useBottomCard(ref: RefObject<HTMLElement | null>, key: string, active = true): void {
  useEffect(() => {
    const node = ref.current;
    if (!active || !node) return;
    const report = () => {
      const rect = node.getBoundingClientRect();
      setBottomCardHeight(key, Math.max(0, window.innerHeight - rect.top));
    };
    report();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(report);
    observer?.observe(node);
    window.addEventListener("resize", report);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", report);
      setBottomCardHeight(key, 0);
    };
  }, [ref, key, active]);
}
