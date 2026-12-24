"use client";

import { useEffect, useState, type RefObject } from "react";
import { scrollStrip } from "@/lib/layout/stripScroll";
import { arrowOutline, railControls, stripArrows } from "@/styles/landingChrome";
import { visuallyHidden } from "@/styles/siteChrome";

/** Sub-pixel card widths leave the row a fraction short of its end. */
const END_SLACK_PX = 2;

/**
 * Previous and next for a row of cards, one card a press. Nothing while every card fits; at either
 * end the arrow that has nowhere to go is off. Works in both reading directions.
 */
export function RailArrows({
  railRef,
  previousLabel,
  nextLabel,
  className = railControls,
}: {
  railRef: RefObject<HTMLElement | null>;
  previousLabel: string;
  nextLabel: string;
  /** Where the arrows sit: under the row, or beside its heading (`headedStripControls`). */
  className?: string;
}) {
  const [reach, setReach] = useState({ back: false, on: false });

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const measure = () => {
      // Right-to-left rows count scrollLeft from 0 downwards.
      const travelled = Math.abs(rail.scrollLeft);
      const back = travelled > END_SLACK_PX;
      const on = rail.scrollWidth - rail.clientWidth - travelled > END_SLACK_PX;
      setReach((now) => (now.back === back && now.on === on ? now : { back, on }));
    };
    measure();
    rail.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(rail);
    for (const card of rail.children) observer?.observe(card);
    // Cards that arrive after the row (products still loading) count too.
    const arrivals = new MutationObserver(measure);
    arrivals.observe(rail, { childList: true });
    return () => {
      rail.removeEventListener("scroll", measure);
      observer?.disconnect();
      arrivals.disconnect();
    };
  }, [railRef]);

  if (!reach.back && !reach.on) return null;

  const arrow = (direction: 1 | -1, label: string, open: boolean, path: string) => (
    <button
      className={arrowOutline}
      type="button"
      disabled={!open}
      onClick={() => scrollStrip(railRef.current, direction, 320)}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
        <path d={path} />
      </svg>
      <span className={visuallyHidden}>{label}</span>
    </button>
  );

  return (
    <div className={className}>
      <div className={stripArrows}>
        {arrow(-1, previousLabel, reach.back, "M15 5l-7 7 7 7")}
        {arrow(1, nextLabel, reach.on, "M9 5l7 7-7 7")}
      </div>
    </div>
  );
}
