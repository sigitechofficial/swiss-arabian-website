"use client";

import { useCallback, useState } from "react";
import { useAddToCart } from "@/features/cart";
import { lineRoom } from "@/features/cart/utils/lineLimit";
import { useMarketMerchSettings } from "@/features/markets/hooks/useMarketMerchSettings";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import type { CartLine } from "@/stores/useCartStore";
import type { ProductSummary } from "../types/product";

export type AddResult =
  /** Added (the bag opens). */
  | { status: "added"; quantity: number }
  /** The bag line is already full: every unit in stock, or the market's per-line limit. */
  | { status: "full"; maxQuantity: number; limitedBy?: CartLine["limitedBy"] };

/**
 * Product-page buying logic shared by every brand's buy box: the quantity picker, stock / price
 * checks, and Add to bag.
 *
 * The picker always means "how many to add" (owner decision 2026-12-11, Sapil plan §4): it starts
 * at 1 on every product page, Add to bag adds that many, and `inBag` says how many the bag already
 * holds. Before, once the product was in the bag the picker showed and edited the bag line (it read
 * 2 on a "fresh" page) while Add to bag added one more, so the number shown and the number added
 * disagreed. The bag itself is where a line's quantity is changed.
 */
export function useProductPurchase(product: ProductSummary, cartLine: CartLine | undefined) {
  const [quantity, setQuantity] = useState(1);
  const { addToCart } = useAddToCart();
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
  /** The most this page can still add: the line's room left (at least 1 to show; `add` says when it is full). */
  const maxQuantity = lineMax == null ? null : Math.max(1, lineMax - inBag);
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
  /** What the picker shows: the units Add to bag will add (never more than the room left). */
  const displayQty = capped(quantity);

  const decrease = useCallback(() => setQuantity((current) => Math.max(1, capped(current) - 1)), [capped]);
  const increase = useCallback(() => setQuantity((current) => capped(current + 1)), [capped]);

  /** Sets the picker to `next`, from 1 up to the room left. */
  const setDisplayQuantity = useCallback(
    (next: number) => setQuantity(Math.max(1, capped(Math.trunc(next)))),
    [capped],
  );

  const add = useCallback((): AddResult => {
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
    // The next tap starts again from 1.
    setQuantity(1);
    return { status: "added", quantity: units };
  }, [addToCart, displayQty, product, room.full, room.limit, room.limitedBy]);

  return {
    needsAlert,
    unavailable,
    displayQty,
    inBag,
    canDecrease: displayQty > 1,
    maxQuantity,
    canIncrease: !room.full && (maxQuantity == null || displayQty < maxQuantity),
    /** The bag line holds its limit: Add to bag is off and says why (`lineFullNote`). */
    room,
    decrease,
    increase,
    setDisplayQuantity,
    add,
  };
}
