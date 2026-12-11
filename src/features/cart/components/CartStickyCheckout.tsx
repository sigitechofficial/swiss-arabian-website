"use client";

import { useEffect, useState, type RefObject } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { BusyAmount, BusyLabel, busyButtonProps } from "@/components/ui/BusyContent";
import { setPinnedBottomBarHeight } from "@/lib/layout/bottomBar";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { cartCta, cartCtaGlyph } from "@/styles/cartChrome";
import { ForwardArrow } from "@/components/ui/ForwardArrow";

/** The bag's columns stack at this width and below (cartLayout), which puts checkout far down. */
const STACKED = "(max-width: 860px)";

/**
 * On a phone the bag lists the items, a product row, the order summary, a promo code and a gift
 * card before "Proceed to checkout", about 800 px down (C89). This bar keeps the total and the
 * checkout button at the bottom of the screen until the summary's own button is in view, so there
 * is only ever one on screen. It reports its height, so the chat button sits above it.
 */
export function CartStickyCheckout({
  total,
  currency,
  label,
  disabled,
  busy = false,
  busyStatus = "",
  onCheckout,
  summaryButtonRef,
}: {
  total: number | null;
  currency: string | null;
  label: string;
  disabled: boolean;
  /** The bag is being updated or checked (QA-72): total and label stay, with a sweep. */
  busy?: boolean;
  busyStatus?: string;
  onCheckout: () => void;
  summaryButtonRef: RefObject<HTMLElement | null>;
}) {
  const copy = useShopCopy();
  const stacked = useMediaQuery(STACKED);
  const [buttonInView, setButtonInView] = useState(true);

  useEffect(() => {
    const target = summaryButtonRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) =>
      setButtonInView(entry?.isIntersecting ?? true),
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [summaryButtonRef]);

  // While the bag updates the total is briefly unknown: the bar stays (with the last total) instead
  // of disappearing and coming back.
  const shown = stacked && !buttonInView && (total != null || busy) && Boolean(currency);
  useEffect(() => {
    setPinnedBottomBarHeight(shown ? 76 : 0);
    return () => setPinnedBottomBarHeight(0);
  }, [shown]);

  if (!shown) return null;
  return (
    <div
      data-cart-sticky-checkout
      // Wraps when large text leaves no room beside the total (UAE-G873).
      className="fixed inset-x-0 bottom-0 z-[200] flex flex-wrap items-center gap-3 border-t border-black/10 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.25)] backdrop-blur"
    >
      <p className="m-0 flex shrink-0 flex-col leading-tight">
        <span className="text-caption tracking-[0.08em] text-sa-muted uppercase">
          {copy("orders.total")}
        </span>
        <BusyAmount className="text-body-lg font-semibold" amount={total} currency={currency} busy={busy} />
      </p>
      <button
        type="button"
        className={`${cartCta} mt-0! mb-0! min-w-[min(100%,9rem)] flex-1`}
        onClick={onCheckout}
        disabled={disabled}
        {...busyButtonProps(busy)}
      >
        <BusyLabel fill busy={busy} status={busyStatus}>
          {/* Never clipped on both sides: a long label ends in "…" (C52). */}
          <span className="min-w-0 truncate">{label}</span>
          <span className={cartCtaGlyph} aria-hidden="true">
            <ForwardArrow />
          </span>
        </BusyLabel>
      </button>
    </div>
  );
}
