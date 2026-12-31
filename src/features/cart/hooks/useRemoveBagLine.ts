"use client";

import { useCallback } from "react";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import { removeItemOptimistic, setQuantityOptimistic } from "../api/optimisticCart";

/** A line backed by the server cart (real sku/variantId): its edits go to the API. */
export function isRemoteLine(line: Pick<CartLine, "remote" | "cartItemId">): boolean {
  return Boolean(line.remote || line.cartItemId);
}

/**
 * Removes one bag line, the same way everywhere (the bag, and the offer page's pieces already in
 * the bag): a server line through the optimistic cart, a local one from the store. Reads only the
 * store, so a page can use it without the bag's quotes and promotions.
 */
export function useRemoveBagLine(): (line: CartLine) => void {
  const removeLocalLine = useCartStore((s) => s.removeLine);
  return useCallback(
    (line: CartLine) => {
      if (isRemoteLine(line)) removeItemOptimistic(line.variantId);
      else removeLocalLine(line.variantId);
    },
    [removeLocalLine],
  );
}

/**
 * Takes one unit of a bag line out: one less when there are several, else the line goes. For a
 * piece that counts once towards a set (the offer page's pieces already in the bag).
 */
export function useTakeOneFromBag(): (line: CartLine) => void {
  const removeLine = useRemoveBagLine();
  const updateLocalQuantity = useCartStore((s) => s.updateQuantity);
  return useCallback(
    (line: CartLine) => {
      if (line.quantity <= 1) {
        removeLine(line);
        return;
      }
      if (isRemoteLine(line)) setQuantityOptimistic(line.variantId, line.quantity - 1);
      else updateLocalQuantity(line.variantId, line.quantity - 1);
    },
    [removeLine, updateLocalQuantity],
  );
}

/**
 * Sets one bag line's quantity, the same way everywhere (the bag, a product card's stepper): a server
 * line through the optimistic cart, a local one in the store. Reads only the store.
 */
export function useSetBagLineQuantity(): (line: CartLine, quantity: number) => void {
  const updateLocalQuantity = useCartStore((s) => s.updateQuantity);
  return useCallback(
    (line: CartLine, quantity: number) => {
      if (isRemoteLine(line)) setQuantityOptimistic(line.variantId, quantity);
      else updateLocalQuantity(line.variantId, quantity);
    },
    [updateLocalQuantity],
  );
}
