"use client";

import { useCartStore } from "@/stores/useCartStore";
import { cartLineForProduct, lineRoom } from "../utils/lineLimit";
import { useMarketLineLimit } from "@/features/markets/hooks/useMarketLineLimit";

/**
 * How much room a product's bag line has, for an Add button on either site (owner, 2026-12-21):
 * `full` turns the button off with "Max 9 in bag". The limit is the line's own from the bag's last
 * answer (the market's per-line limit, or its stock when lower), else the market's per-line limit,
 * so the button is off as soon as the bag shows the most allowed, not after the bag answers.
 * The add itself is refused at the limit too (`useAddToCart`), so a button that does not read this
 * still cannot go past it.
 */
export function useBagLineRoom(product: { variantId?: string | null; sku?: string | null; slug?: string | null }) {
  const line = useCartStore((state) => cartLineForProduct(state.lines, product));
  const marketLineLimit = useMarketLineLimit();
  return lineRoom(line, marketLineLimit());
}
