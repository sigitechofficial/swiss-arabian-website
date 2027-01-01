"use client";

import { useEffect, useState, type RefObject } from "react";
import { BusyAmount } from "@/components/ui/BusyContent";
import { setPinnedBottomBarHeight } from "@/lib/layout/bottomBar";

/** The offer page's tray and summary stop being sticky below this width (globals.css .bundle-dock). */

/**
 * QA-108: on a phone the bundle box sits at the top of the page, so after scrolling to the products
 * the shopper no longer sees what they picked. While the box's own button is off screen this bar keeps
 * the count ("1 of 3", which pulses on each add), the total and the add button at the bottom, in
 * about 72px. It reports its height so the floating assistant button sits above it (lib/layout/bottomBar).
 */
export function OfferShopBar({
  summaryButtonRef,
  picked,
  pickedCount,
  total,
  busy = false,
  currency,
  label,
  ready,
  statusId,
  onAdd,
}: {
  summaryButtonRef: RefObject<HTMLElement | null>;
  /** "1 of 3". */
  picked: string;
  pickedCount: number;
  total: number | null;
  /** A newer quote is on its way: the last total, with a sweep. */
  busy?: boolean;
  currency: string | null;
  label: string;
  ready: boolean;
  /** The box's status line ("Add 2 more to unlock…"), which says why the button is disabled. */
  statusId: string;
  onAdd: () => void;
}) {
  const [buttonInView, setButtonInView] = useState(true);

  useEffect(() => {
    const target = summaryButtonRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setButtonInView(entry?.isIntersecting ?? true));
    observer.observe(target);
    return () => observer.disconnect();
  }, [summaryButtonRef]);

  // Every screen size now (owner, 2027-01-01): the summary above is no longer pinned, so once its
  // button scrolls away this slim bar carries the picks, the total and the button.
  const shown = !buttonInView;
  useEffect(() => {
    setPinnedBottomBarHeight(shown ? 72 : 0);
    return () => setPinnedBottomBarHeight(0);
  }, [shown]);

  if (!shown) return null;
  return (
    <div
      data-offer-shop-bar
      className="below-bar-fill [--below-bar:white] fixed inset-x-0 bottom-0 z-[200] flex items-center gap-3 bg-white/95 px-[max(1rem,calc((100vw-72rem)/2))] pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.25)] backdrop-blur"
    >
      <p className="m-0 flex min-w-0 shrink-0 flex-col leading-tight">
        {/* Re-mounted on each add, so the count pulses once (reduced motion: no pulse). */}
        <span key={pickedCount} className="text-label font-medium text-copper offer-row">
          {picked}
        </span>
        {total != null && currency ? (
          <BusyAmount className="text-body font-medium" amount={total} currency={currency} busy={busy} />
        ) : null}
      </p>
      <button
        type="button"
        className={`flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-full border-0 px-3 text-body-sm font-medium whitespace-nowrap text-white ${ready ? "cursor-pointer bg-copper hover:bg-copper-deep" : "cursor-not-allowed bg-black/[0.08] text-black/40!"}`}
        disabled={!ready}
        aria-describedby={statusId}
        onClick={onAdd}
      >
        <span className="min-w-0 truncate">{label}</span>
      </button>
    </div>
  );
}
