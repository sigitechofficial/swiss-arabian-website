"use client";

import { useCartStore } from "@/stores/useCartStore";
import { cartLineForProduct, lineRoom } from "../utils/lineLimit";

/**
 * How much room a product's bag line has, for an Add button on either site (owner, 2026-12-21):
 * `full` turns the button off with "Max 9 in bag". The limit is the line's own from the bag's last
 * answer (the market's per-line limit, or its stock when lower), so a card needs no market data.
 * The add itself is refused at the limit too (`useAddToCart`), so a button that does not read this
 * still cannot go past it.
 */
export function useBagLineRoom(product: { variantId?: string | null; sku?: string | null; slug?: string | null }) {
  const line = useCartStore((state) => cartLineForProduct(state.lines, product));
  return lineRoom(line, null);
}
