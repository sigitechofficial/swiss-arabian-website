"use client";

import { useHydrated } from "@/hooks/useHydrated";
import { peekPendingCoupon } from "../utils/pendingCoupon";

/**
 * The promo code a guest typed in the bag that needs sign-in (C74), shown on the sign-in and
 * create-account pages so they know why they are there and that it will be applied. Read once the
 * page has loaded in the browser: it lives in this tab's storage, which the server never sees.
 */
export function usePendingCouponCode(): string | null {
  const hydrated = useHydrated();
  return hydrated ? peekPendingCoupon() : null;
}
