"use client";

import { useCallback, useState } from "react";
import { setQuantityOptimistic, useAddToCart } from "@/features/cart";
import { atLineLimit } from "@/features/cart/utils/lineLimit";
import { useMarketMerchSettings } from "@/features/markets/hooks/useMarketMerchSettings";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import type { ProductSummary } from "../types/product";

export type AddResult =
  /** Added (the bag opens). */
  | { status: "added"; quantity: number }
  /** The bag line is already full: every unit in stock, or the market's per-line limit. */
  | { status: "full"; maxQuantity: number; limitedBy?: CartLine["limitedBy"] };

/**
 * Product-page buying logic shared by every brand's buy box: the quantity
 * picker (which edits the bag line directly once the product is in the bag),
 * stock / price checks, and Add to bag.
 */
export function useProductPurchase(product: ProductSummary, cartLine: CartLine | undefined) {
  const [quantity, setQuantity] = useState(1);
  const updateLocalQuantity = useCartStore((s) => s.updateQuantity);
  const { addToCart } = useAddToCart();
  const { maxQuantityPerLine } = useMarketMerchSettings();
  /**
   * The most the picker or the bag line can reach (UAE-G461): the line's own limit from the cart
   * answer (stock and the market's limit) once it is in the bag, else the market's per-line
   * limit. Null: no limit (the cart still refuses more than is in stock).
   */
  const maxQuantity = cartLine?.maxQuantity ?? maxQuantityPerLine;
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
  const displayQty = cartLine ? cartLine.quantity : quantity;

  const setLineQuantity = useCallback(
    (line: CartLine, next: number) => {
      if (line.remote || line.cartItemId) {
        setQuantityOptimistic(line.variantId, next);
      } else {
        updateLocalQuantity(line.variantId, next);
      }
    },
    [updateLocalQuantity],
  );

  const decrease = useCallback(() => {
    if (cartLine) {
      setLineQuantity(cartLine, Math.max(1, cartLine.quantity - 1));
      return;
    }
    setQuantity((current) => Math.max(1, current - 1));
  }, [cartLine, setLineQuantity]);

  const increase = useCallback(() => {
    if (cartLine) {
      setLineQuantity(cartLine, capped(cartLine.quantity + 1));
      return;
    }
    setQuantity((current) => capped(current + 1));
  }, [capped, cartLine, setLineQuantity]);

  /** Sets the picker (or the bag line) to `next`, from 1 up to the limit. */
  const setDisplayQuantity = useCallback(
    (next: number) => {
      const value = Math.max(1, capped(Math.trunc(next)));
      if (cartLine) setLineQuantity(cartLine, value);
      else setQuantity(value);
    },
    [capped, cartLine, setLineQuantity],
  );

  const add = useCallback((): AddResult => {
    if (cartLine?.maxQuantity != null && atLineLimit(cartLine)) {
      return { status: "full", maxQuantity: cartLine.maxQuantity, limitedBy: cartLine.limitedBy };
    }
    const units = cartLine ? 1 : quantity;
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
    return { status: "added", quantity: units };
  }, [addToCart, cartLine, product, quantity]);

  return {
    needsAlert,
    unavailable,
    displayQty,
    canDecrease: displayQty > 1,
    maxQuantity,
    canIncrease: maxQuantity == null || displayQty < maxQuantity,
    decrease,
    increase,
    setDisplayQuantity,
    add,
  };
}
