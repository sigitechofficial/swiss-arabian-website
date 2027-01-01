"use client";

import { useEffect, useId, useRef, useState } from "react";
import { fullLineMessage, lineFullNote } from "@/features/cart/utils/lineLimit";
import { formatMoney } from "@/lib/format/money";
import { visuallyHidden } from "@/styles/siteChrome";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { WishlistHeartButton } from "@/features/wishlist/components/WishlistHeartButton";
import { StockAlertButton } from "./StockAlertButton";
import { buySlot, pdpAdd, pdpBuy, pdpBuyDocked, pdpBuyInline, pdpQty, pdpQtyBtn, pdpQtyValue, pdpStatus, pdpWish } from "@/styles/pdpChrome";
import type { CartLine } from "@/stores/useCartStore";
import type { CatalogProduct } from "../../constants/catalogProducts";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { useProductPurchase } from "../../hooks/useProductPurchase";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { setPinnedBottomBarHeight } from "@/lib/layout/bottomBar";

type PdpBuyBarProps = {
  product: CatalogProduct;
  cartLine: CartLine | undefined;
  onQuantityChange?: (quantity: number) => void;
};

/**
 * Whether the phone buy bar is pinned to the bottom (UAE-G829): its slot is below the fold, or
 * above the header (scrolled past); never while the footer shows.
 */
export function shouldDockBuyBar(input: {
  slotTop: number;
  slotBottom: number;
  barHeight: number;
  viewportHeight: number;
  headerBottom: number;
  footerTop: number;
}): boolean {
  if (input.footerTop < input.viewportHeight) return false;
  const belowFold = input.slotTop > input.viewportHeight - input.barHeight + 1;
  const scrolledPast = input.slotBottom < input.headerBottom;
  return belowFold || scrolledPast;
}

/**
 * When the price leaves the button's one line for its own smaller line: by the room inside the button.
 * A dirham price in English needs about 250px, so it stays on the line (owner, 2026-12-17: it stood
 * under "Add to bag" in a 344px button); a longer label or price ("Ajouter au panier", "AED 1,250.00") more.
 */
const LONG_ADD_LABEL = 24;
const PRICE_ROW = {
  short: {
    price: "@max-[17rem]:basis-full @max-[17rem]:text-center @max-[17rem]:text-caption @max-[17rem]:tracking-normal @max-[17rem]:normal-case",
    dot: "@max-[17rem]:hidden",
  },
  long: {
    price: "@max-[24rem]:basis-full @max-[24rem]:text-center @max-[24rem]:text-caption @max-[24rem]:tracking-normal @max-[24rem]:normal-case",
    dot: "@max-[24rem]:hidden",
  },
} as const;

/**
 * The row's height in the page while it is pinned: without the safe-area room under the pinned bar
 * (its bottom padding is otherwise the same as its top one), so the page never moves as it pins.
 */
export function buyRowHeight(barHeight: number, paddingTop: number, paddingBottom: number): number {
  return barHeight - Math.max(0, paddingBottom - paddingTop);
}

export function PdpBuyBar({ product, cartLine, onQuantityChange }: PdpBuyBarProps) {
  const copy = useShopCopy();
  const [status, setStatus] = useState("");
  const qtyLabelId = useId();
  const [buyDocked, setBuyDocked] = useState(false);
  const [buyBarHeight, setBuyBarHeight] = useState<number | null>(null);
  const [buyRow, setBuyRow] = useState<number | null>(null);
  const buySlotRef = useRef<HTMLDivElement>(null);
  const buyBarRef = useRef<HTMLDivElement>(null);
  const purchase = useProductPurchase(product, cartLine);
  // This shopper's unit price (list, markdown, automatic discount: the one rule, D56).
  const unitPrice = useProductDisplayPrice(product);
  const { displayQty, needsAlert } = purchase;
  // Not known yet: the button names no price rather than one the bag may not charge.
  const addPrice = unitPrice && !unitPrice.pending ? formatMoney(unitPrice.now * Math.max(1, Number(displayQty) || 1), unitPrice.currency) : null;
  const priceRow = addPrice && copy("addToBag").length + addPrice.length > LONG_ADD_LABEL ? PRICE_ROW.long : PRICE_ROW.short;

  useResetOnChange(product.slug, () => {
    setStatus("");
  });

  useEffect(() => {
    onQuantityChange?.(displayQty);
  }, [displayQty, onQuantityChange]);

  // Pin the same Add-to-bag row to the viewport bottom whenever its natural slot is out of view:
  // still below the fold, or scrolled up past the header (the shopper is reading notes or reviews,
  // UAE-G829). It goes back into its slot when the slot is on screen, and steps aside once the
  // footer is in view (it would cover the footer's links). Desktop stays in normal flow.
  useEffect(() => {
    const slot = buySlotRef.current;
    const bar = buyBarRef.current;
    if (!slot || !bar || typeof window === "undefined") return;

    const mq = window.matchMedia("(max-width: 767px)");

    const measure = () => {
      const height = bar.getBoundingClientRect().height;
      if (height) {
        const style = window.getComputedStyle(bar);
        setBuyBarHeight(height);
        setBuyRow(buyRowHeight(height, parseFloat(style.paddingTop) || 0, parseFloat(style.paddingBottom) || 0));
      }
      return height;
    };

    const syncDock = () => {
      if (!mq.matches) {
        setBuyDocked(false);
        return;
      }
      const height = measure() || 72;
      const rect = slot.getBoundingClientRect();
      const headerBottom = Math.max(0, document.querySelector("[data-navbar]")?.getBoundingClientRect().bottom ?? 0);
      const footerTop = document.querySelector("footer")?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;
      setBuyDocked(
        shouldDockBuyBar({
          slotTop: rect.top,
          slotBottom: rect.bottom,
          barHeight: height,
          viewportHeight: window.innerHeight,
          headerBottom,
          footerTop,
        }),
      );
    };

    syncDock();
    window.addEventListener("scroll", syncDock, { passive: true });
    window.addEventListener("resize", syncDock);
    mq.addEventListener("change", syncDock);
    const resize = new ResizeObserver(syncDock);
    resize.observe(bar);

    return () => {
      window.removeEventListener("scroll", syncDock);
      window.removeEventListener("resize", syncDock);
      mq.removeEventListener("change", syncDock);
      resize.disconnect();
    };
  }, [product.slug]);

  // While pinned, tell floating buttons (the assistant launcher) to sit above this bar.
  useEffect(() => {
    setPinnedBottomBarHeight(buyDocked ? (buyBarHeight ?? 72) : 0);
    return () => setPinnedBottomBarHeight(0);
  }, [buyDocked, buyBarHeight]);

  return (
    <>
      {!needsAlert ? (
        // The picker is how many Add to bag adds: named for screen readers only (Swiss Arabian,
        // 2026-12-24: no "Quantity to add" on the page). What the bag already holds is on the bag's
        // own icon, not repeated here (owner, 2026-12-25).
        <span id={qtyLabelId} className={visuallyHidden}>
          {copy("pdp.quantityToAdd")}
        </span>
      ) : null}
      <div
        ref={buySlotRef}
        data-pdp-buy-slot
        className={buySlot}
        style={buyDocked && buyRow ? { minHeight: buyRow } : undefined}
      >
        <div ref={buyBarRef} className={`${pdpBuy} ${buyDocked ? pdpBuyDocked : pdpBuyInline}`}>
          {needsAlert && product.price == null ? (
            <p className={`${pdpStatus} flex items-center`}>{copy("pdp.unavailable")}</p>
          ) : needsAlert ? null : (
          <div className={pdpQty}>
            <button
              className={pdpQtyBtn}
              type="button"
              aria-label={copy("cart.line.decreaseQty")}
              disabled={!purchase.canDecrease}
              onClick={purchase.decrease}
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M4 10h12" />
              </svg>
            </button>
            <span className={pdpQtyValue} aria-live="polite" aria-labelledby={qtyLabelId}>
              {displayQty}
            </span>
            <button
              className={pdpQtyBtn}
              type="button"
              aria-label={copy("cart.line.increaseQty")}
              disabled={!purchase.canIncrease}
              onClick={purchase.increase}
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M10 4v12M4 10h12" />
              </svg>
            </button>
          </div>
          )}

          {needsAlert ? (
            <StockAlertButton product={product} />
          ) : (
            <button
              className={`${pdpAdd} @container`}
              type="button"
              // The bag line already holds its limit: the button is simply off (owner, 2026-12-26; it
              // said "Max 9 in bag"), so a shopper is stopped here instead of by the bag's refusal
              // after more taps. Why is in its tooltip and read out.
              // In the bag the stepper is the bag line and the button opens the bag (owner 2027-01-01, as the
              // product cards): never off then.
              disabled={!purchase.editsLine && purchase.room.full}
              title={purchase.editsLine ? undefined : (lineFullNote(purchase.room, copy) ?? undefined)}
              onClick={() => {
                const result = purchase.add();
                // Added: the bag's own message says so once the bag accepts it (and is read out),
                // so the page keeps no second, lasting line. Only "the bag already has the most
                // you can buy" stays here, next to the button.
                setStatus(result.status === "full" ? fullLineMessage(result, copy) : "");
              }}
            >
              {purchase.editsLine ? (
                <span className="whitespace-nowrap">{copy("cart.drawer.viewBag")}</span>
              ) : (
                <>
                  {/* Phones: "Add", as on the product cards; a screen reader still hears the whole name. */}
                  <span className="whitespace-nowrap max-[767px]:sr-only">{copy("addToBag")}</span>
                  <span className="hidden max-[767px]:inline" aria-hidden="true">
                    {copy("addToBagShort")}
                  </span>
                </>
              )}
              {purchase.room.full && !purchase.editsLine ? <span className="sr-only">{lineFullNote(purchase.room, copy)}</span> : null}
              {/* Phones: the price shows just above the bar, so the button stays on one line
                  ("ADD TO BAG · AED 495.00" wrapped onto two at 375 px). */}
              {/* What this tap adds: the unit price times the quantity chosen (Azure dev QA-11:
                  at 2 the button still read the price of one, while the bag added two). */}
              {/* One line when the button has room ("ADD TO BAG · ⃃390.00"); in a narrower button
                  (a container query on the button itself, not the screen) the price is its own,
                  smaller second line, never a "· price" broken across two (seen at 343 px). */}
              {addPrice && !purchase.room.full && !purchase.editsLine ? (
                <span className={`whitespace-nowrap max-[767px]:hidden ${priceRow.price}`}>
                  <span className={priceRow.dot} aria-hidden="true">
                    {" · "}
                  </span>
                  {addPrice}
                </span>
              ) : null}
            </button>
          )}

          {/* Saves to the customer's wishlist through the backend. Sends signed-out shoppers to sign in. */}
          <WishlistHeartButton productId={product.id} productName={product.title} size="pdp" className={pdpWish} />
        </div>
      </div>

      {status ? (
        <p className={pdpStatus} role="status">
          {status}
        </p>
      ) : null}
    </>
  );
}
