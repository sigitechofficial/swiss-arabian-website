"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { CheckoutSessionResponse } from "../../types/checkout";
import { orderLimitText } from "../../utils/orderLimits";

/** Says at the top of checkout that this bag is below or above what the market takes (both brands). */
export function OrderLimitNote({ session, className }: { session: CheckoutSessionResponse | null; className: string }) {
  const text = orderLimitText(session?.orderLimits, session?.currency, useShopCopy());
  return text ? (
    <p className={className} role="status" data-order-limit>
      {text}
    </p>
  ) : null;
}
