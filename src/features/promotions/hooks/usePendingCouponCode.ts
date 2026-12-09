"use client";

import { useEffect, useState } from "react";
import { peekPendingCoupon } from "../utils/pendingCoupon";

/**
 * The promo code a guest typed in the bag that needs sign-in (C74), shown on the sign-in and
 * create-account pages so they know why they are there and that it will be applied. Read after
 * the page loads: it lives in this tab's storage, which the server never sees.
 */
export function usePendingCouponCode(): string | null {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    setCode(peekPendingCoupon());
  }, []);
  return code;
}
