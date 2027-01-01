"use client";

import { orderCutoffText, useMinutesToCutoff } from "@/features/catalog/hooks/useOrderCutoff";
import { useMarketDelivery } from "@/features/markets/hooks/useMarketDelivery";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/**
 * "Order within 2 h 15 min for dispatch today." under checkout's delivery options (owner 2027-01-01), from
 * the same cut-off the product page and the shipping page use (Markets → shipping). Shown for the method
 * that has the cut-off, while it is still ahead; otherwise nothing.
 */
export function CheckoutDispatchLine({ methodCode, className = "" }: { methodCode: string | null | undefined; className?: string }) {
  const t = useShopCopy();
  const { delivery } = useMarketDelivery();
  const standard = delivery?.standard ?? null;
  const cutoff = standard && methodCode && standard.methodCode === methodCode ? (standard.orderCutoff ?? null) : null;
  const minutes = useMinutesToCutoff(cutoff);
  if (minutes == null) return null;
  return (
    <p className={className} role="status">
      {orderCutoffText(minutes, t)}
    </p>
  );
}
