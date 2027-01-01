"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { setPinnedBottomBarHeight } from "@/lib/layout/bottomBar";
import { MediaImage } from "@/components/ui/MediaImage";
import { useProductPurchase } from "@/features/catalog/hooks/useProductPurchase";
import type { ProductSummary } from "@/features/catalog/types/product";
import type { CartLine } from "@/stores/useCartStore";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Button, Wrap } from "../../ui";
import { cx, tintStyle, type SapilTint } from "../../ui/shared";

/**
 * Add-to-bag bar fixed to the bottom of the screen once the buy box's Add to
 * bag row has scrolled up out of view (v9 product page, version B extras).
 * Hidden bars are inert (not focusable, not read out).
 */
export function StickyBuyBar({
  watchRef,
  name,
  price,
  image,
  tile,
  product,
  cartLine,
}: {
  /** the buy box's Add to bag row */
  watchRef: RefObject<HTMLElement | null>;
  name: string;
  price: ReactNode;
  image?: string | null;
  tile: SapilTint;
  product: ProductSummary;
  cartLine: CartLine | undefined;
}) {
  const t = useSapilCopy();
  const [on, setOn] = useState(false);
  // One more of the product (the bag opens), like the buy box's button at quantity 1.
  const purchase = useProductPurchase(product, cartLine);
  const onAdd = () => void purchase.add();

  useEffect(() => {
    const node = watchRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      setOn(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [watchRef]);

  // While it shows, the floating assistant button sits above it (lib/layout/bottomBar), as on Swiss Arabian.
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setPinnedBottomBarHeight(on ? (bar.current?.offsetHeight ?? 72) : 0);
    return () => setPinnedBottomBarHeight(0);
  }, [on]);
  // Sections and cards on this page fit the screen above the bar (--sapil-fit-h, theme.css): its height
  // counts for as long as the page has the bar, shown or not, so nothing resizes when it slides in.
  useEffect(() => {
    const root = document.documentElement;
    const node = bar.current;
    const write = () => root.style.setProperty("--sapil-pinned-h", `${Math.ceil(node?.offsetHeight ?? 72)}px`);
    write();
    const observer = typeof ResizeObserver === "undefined" || !node ? null : new ResizeObserver(write);
    if (node) observer?.observe(node);
    return () => {
      observer?.disconnect();
      root.style.removeProperty("--sapil-pinned-h");
    };
  }, []);

  return (
    <div
      ref={bar}
      data-sapil="sticky-buy"
      inert={!on}
      aria-hidden={!on}
      className={cx(
        "below-bar-fill fixed inset-x-0 bottom-0 z-[45] bg-sapil-white border-t border-sapil-line [transition:transform_.35s_var(--sapil-ease)]",
        on ? "[transform:none]" : "[transform:translateY(100%)]",
      )}
    >
      <Wrap className="flex items-center gap-[14px] h-[72px] max-900:h-[64px]">
        {image ? (
          <span
            style={tintStyle("--sapil-tile", tile)}
            className="relative w-[48px] h-[48px] rounded-[12px] bg-sapil-tile grid place-items-center overflow-hidden max-900:hidden"
          >
            <MediaImage src={image} alt="" width={48} height={48} sizes="48px" className="h-[88%] w-auto object-contain" />
          </span>
        ) : null}
        <span className="me-auto text-[14px] min-w-0">
          <b className="block font-[500] truncate">{name}</b>
          <span className="tabular-nums">{price}</span>
        </span>
        {/* The bag already holds the most one order can have: off, and says so (owner, 2026-12-21). In the bag:
            "View bag", as the buy box (owner 2027-01-01). */}
        <Button variant="bag" onClick={onAdd} disabled={!purchase.editsLine && purchase.room.full}>
          {purchase.editsLine
            ? t("product.viewBag")
            : purchase.room.full && purchase.room.limit != null
            ? purchase.room.limitedBy === "LINE_LIMIT"
              ? t("product.lineLimitInBag", { count: purchase.room.limit })
              : t("bag.stockLimit", { count: purchase.room.limit })
            : t("product.addToBag")}
        </Button>
      </Wrap>
    </div>
  );
}
