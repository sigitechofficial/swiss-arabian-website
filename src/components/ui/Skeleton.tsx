"use client";

import { useEffect, useState } from "react";

/**
 * Content-shaped loading (QA-102, the owner: "this looks really bad" about the black medallion
 * with the perfume GIF and "LOADING …" caps). Blocks the size of what is coming, sweeping like
 * the buttons' busy state (reduced motion: still blocks), so nothing jumps when the content lands.
 */

const sweep =
  "relative overflow-hidden rounded-[4px] bg-[var(--cream-2)] after:absolute after:inset-0 after:animate-mega-shimmer after:bg-[length:250%_100%] after:bg-[linear-gradient(100deg,transparent_30%,color-mix(in_oklab,white_65%,transparent)_50%,transparent_70%)] after:content-[''] motion-reduce:after:animate-none motion-reduce:after:bg-none";

/** One grey block of a given size (Tailwind size classes). */
export function SkeletonBlock({ className }: { className: string }) {
  return <span className={`block ${sweep} ${className}`} aria-hidden="true" />;
}

/** A line of text: full width unless told otherwise. */
export function SkeletonLine({ className = "w-full" }: { className?: string }) {
  return <SkeletonBlock className={`h-[0.9em] ${className}`} />;
}

/** True once a load has taken longer than `ms`: time for a calm "try again" (QA-102: never endless). */
export function useSlowLoad(ms = 8000): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setSlow(true), ms);
    return () => window.clearTimeout(id);
  }, [ms]);
  return slow;
}

/** A bag line: picture, name and size, price, quantity pill (drawer, bag page). */
export function SkeletonBagLine() {
  return (
    <div className="flex gap-3.5 py-4">
      <SkeletonBlock className="size-[76px] shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
        <div className="flex justify-between gap-3">
          <SkeletonLine className="w-1/2" />
          <SkeletonLine className="w-16" />
        </div>
        <SkeletonLine className="w-1/3" />
        <SkeletonBlock className="mt-1 h-9 w-24 rounded-full" />
      </div>
    </div>
  );
}

/** A list row (orders, wishlist, rewards, addresses). */
export function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 border-b border-[var(--line)] py-4">
      <SkeletonBlock className="size-14 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <SkeletonLine className="w-2/5" />
        <SkeletonLine className="w-1/4" />
      </div>
      <SkeletonLine className="w-16" />
    </div>
  );
}

/** A form field: label line and a 46px field (the site's field height). */
export function SkeletonField() {
  return (
    <div className="flex flex-col gap-2">
      <SkeletonLine className="w-24" />
      <SkeletonBlock className="h-[46px] w-full rounded-[10px]" />
    </div>
  );
}

/** A product card (catalog, collections): the card's 4:5 picture, name and price. */
export function SkeletonCard() {
  return (
    <div className="flex flex-col gap-2">
      <SkeletonBlock className="aspect-[4/5] w-full" />
      <SkeletonLine className="w-3/4" />
      <SkeletonLine className="w-1/3" />
    </div>
  );
}
