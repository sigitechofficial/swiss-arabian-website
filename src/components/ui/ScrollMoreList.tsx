"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A list that scrolls on its own inside a fixed-height column (desktop checkout summary, QA-73):
 * only the items scroll, so the totals under it stay in view. While more items are below, a soft
 * fade marks the cut edge and a round "more" button sits over the fade; it scrolls the list one
 * view down and goes away at the end or when everything fits. It stands in for the scrollbar,
 * which is hidden: it pushed the prices out of line with the totals (owner, 2026-12-25). The end is watched with an
 * IntersectionObserver on a marker after the last item (no scroll handlers).
 */
export function ScrollMoreList({
  children,
  label,
  moreLabel,
  className,
  frameClassName,
  minHeight = 0,
}: {
  children: ReactNode;
  /** The list's name for screen readers ("Items in your order"). */
  label: string;
  /** The button's name for screen readers ("Show more items"). */
  moreLabel: string;
  /** The scrolling box's classes (its max height comes from the parent's layout). */
  className?: string;
  /** The outer frame's classes (e.g. flex-shrink inside a flex column). */
  frameClassName?: string;
  /** Never shrinks under this (px), or under the whole list when that is shorter. */
  minHeight?: number;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLSpanElement>(null);
  const [moreBelow, setMoreBelow] = useState(false);
  // "Two lines or the whole list, whichever is shorter": a short list is never padded out.
  const [floor, setFloor] = useState(0);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || !minHeight || typeof ResizeObserver === "undefined") return;
    const content = box.firstElementChild;
    const measure = () => setFloor(Math.min(minHeight, box.scrollHeight));
    measure();
    const observer = new ResizeObserver(measure);
    if (content) observer.observe(content);
    return () => observer.disconnect();
  }, [minHeight]);

  useEffect(() => {
    const box = boxRef.current;
    const end = endRef.current;
    if (!box || !end || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setMoreBelow(!(entry?.isIntersecting ?? true)), {
      root: box,
      threshold: 1,
    });
    observer.observe(end);
    return () => observer.disconnect();
  }, []);

  const scrollOn = () => {
    const box = boxRef.current;
    if (!box) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    box.scrollBy({ top: box.clientHeight * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className={`relative flex min-h-0 flex-col ${frameClassName ?? ""}`} style={floor ? { minHeight: floor } : undefined}>
      <div
        ref={boxRef}
        role="region"
        aria-label={label}
        // Keyboard users scroll it with the arrow keys.
        tabIndex={0}
        className={`min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden outline-none focus-visible:ring-2 focus-visible:ring-copper ${className ?? ""}`}
      >
        {children}
        {/* Room for the button, so the last item can scroll fully clear of it. */}
        <span ref={endRef} className={`block ${moreBelow ? "h-12" : "h-px"}`} aria-hidden="true" />
      </div>
      {moreBelow ? (
        <>
          <span
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-[linear-gradient(to_top,white,transparent)]"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={scrollOn}
            aria-label={moreLabel}
            className="absolute inset-x-0 bottom-2 mx-auto grid size-9 cursor-pointer place-items-center rounded-full border border-[var(--line)] bg-white text-[var(--ink)] shadow-[0_4px_12px_rgba(0,0,0,0.08)] hover:border-[var(--ink)]"
          >
            <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M5 8l5 5 5-5" />
            </svg>
          </button>
        </>
      ) : null}
    </div>
  );
}
