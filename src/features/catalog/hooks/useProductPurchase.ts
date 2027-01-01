"use client";

import { useCallback, useState } from "react";
import { useAddToCart } from "@/features/cart";
import { useSetBagLineQuantity } from "@/features/cart/hooks/useRemoveBagLine";
import { useUiStore } from "@/stores/useUiStore";
import { lineRoom } from "@/features/cart/utils/lineLimit";
import { useMarketMerchSettings } from "@/features/markets/hooks/useMarketMerchSettings";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import type { CartLine } from "@/stores/useCartStore";
import type { ProductSummary } from "../types/product";

export type AddResult =
  /** Added (the bag opens). */
  | { status: "added"; quantity: number }
  /** Already in the bag: the picker edits the bag line, so the button opens the bag. */
  | { status: "opened" }
  /** The bag line is already full: every unit in stock, or the market's per-line limit. */
  | { status: "full"; maxQuantity: number; limitedBy?: CartLine["limitedBy"] };

/**
 * Product-page buying logic shared by every brand's buy box: the quantity picker, stock / price
 * checks, and Add to bag.
 *
 * As on the product cards (owner 2027-01-01: "why quantity resets on adding to bag on the product page, but on
 * product cards it shows?"): before the product is in the bag the picker says how many to add (from 1), and
 * Add to bag adds that many. Once it is in the bag the picker shows the bag's count and − / + change the bag
 * line itself, and the button becomes "View bag". So the number shown is always what the bag holds; nothing
 * is added twice. (It replaces the 2026-12-11 rule "the picker always means how many to add, back to 1
 * after each add", whose 1 after adding read as if the bag had been emptied.)
 */
export function useProductPurchase(product: ProductSummary, cartLine: CartLine | undefined) {
  const [quantity, setQuantity] = useState(1);
  const { addToCart } = useAddToCart();
  const setLineQuantity = useSetBagLineQuantity();
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const { maxQuantityPerLine } = useMarketMerchSettings();
  /** Units of this product already in the bag. */
  const inBag = cartLine?.quantity ?? 0;
  /**
   * The most one line may hold (UAE-G461): the line's own limit from the cart answer (stock and the
   * market's limit) once it is in the bag, else the market's per-line limit. Null: no limit (the
   * cart still refuses more than is in stock).
   */
  const room = lineRoom(cartLine, maxQuantityPerLine);
  const lineMax = room.limit;
  /** In the bag, the picker is the line (up to its limit); before, what can still be added (at least 1). */
  const maxQuantity = lineMax == null ? null : cartLine && inBag > 0 ? lineMax : Math.max(1, lineMax - inBag);
  /** The picker edits the bag line (the product is in the bag). */
  const editsLine = Boolean(cartLine) && inBag > 0;
  const capped = useCallback(
    (next: number) => (maxQuantity == null ? next : Math.min(maxQuantity, next)),
    [maxQuantity],
  );

  useResetOnChange(product.slug, () => setQuantity(1));

  /** No price, not sellable or out of stock: offer a back-in-stock alert instead. */
  const needsAlert =
    product.price == null || product.isSellable === false || product.inStock === false;
  /** No price at all: "Unavailable". */
  const unavailable = product.price == null;
  /** What the picker shows: the bag's count once it is in the bag, else the units Add to bag will add. */
  const displayQty = editsLine ? inBag : capped(quantity);

  /** Sets the picker to `next`, from 1 up to the limit: the bag line itself once the product is in the bag. */
  const setDisplayQuantity = useCallback(
    (next: number) => {
      const units = Math.max(1, capped(Math.trunc(next)));
      if (editsLine && cartLine) {
        if (units !== inBag) setLineQuantity(cartLine, units);
      } else setQuantity(units);
    },
    [capped, cartLine, editsLine, inBag, setLineQuantity],
  );
  const decrease = useCallback(() => setDisplayQuantity(displayQty - 1), [displayQty, setDisplayQuantity]);
  const increase = useCallback(() => setDisplayQuantity(displayQty + 1), [displayQty, setDisplayQuantity]);

  const add = useCallback((): AddResult => {
    if (editsLine) {
      setCartOpen(true);
      return { status: "opened" };
    }
    if (room.full && room.limit != null) {
      return { status: "full", maxQuantity: room.limit, limitedBy: room.limitedBy };
    }
    const units = displayQty;
    void addToCart({
      sku: product.sku,
      variantId: product.variantId,
      slug: product.slug,
      title: product.title,
      imageUrl: product.imageUrl,
      price: product.price,
      currency: product.currency,
      quantity: units,
    });
    // Once the line exists the picker shows it; should it be removed in the bag, adding starts from 1 again.
    setQuantity(1);
    return { status: "added", quantity: units };
  }, [addToCart, displayQty, editsLine, product, room.full, room.limit, room.limitedBy, setCartOpen]);

  return {
    needsAlert,
    unavailable,
    displayQty,
    inBag,
    /** In the bag: − / + change the bag line and the button reads "View bag". */
    editsLine,
    canDecrease: displayQty > 1,
    maxQuantity,
    canIncrease: editsLine ? lineMax == null || inBag < lineMax : !room.full && (maxQuantity == null || displayQty < maxQuantity),
    /** The bag line holds its limit: Add to bag is off and says why (`lineFullNote`). */
    room,
    decrease,
    increase,
    setDisplayQuantity,
    add,
  };
}
