"use client";

import { useHydrated } from "@/hooks/useHydrated";
import { useGoogleViewCart } from "@/lib/analytics/useAdEvents";
import { appliedCouponCodes } from "@/features/promotions/types/promotions";
import { useCartStore } from "@/stores/useCartStore";

/**
 * Google's "bag seen", for the bag page and the side cart (`seen`: it is open). Once per bag for each
 * of them until the page is loaded again, and only when the server has priced the bag.
 */
export function useBagSeen(seen = true): void {
  const mounted = useHydrated();
  const cartId = useCartStore((s) => s.cartId);
  const lines = useCartStore((s) => s.lines);
  const totals = useCartStore((s) => s.totals);
  const promotions = useCartStore((s) => s.promotions);
  useGoogleViewCart(
    seen && mounted && cartId && totals && lines.length > 0
      ? {
          id: cartId,
          items: lines.map((line) => ({
            sku: line.sku,
            name: line.title,
            quantity: line.quantity,
            unitPrice: line.unitPrice > 0 ? line.unitPrice : null,
          })),
          total: totals.total,
          currency: totals.currency,
          coupons: appliedCouponCodes(promotions),
        }
      : null,
  );
}
