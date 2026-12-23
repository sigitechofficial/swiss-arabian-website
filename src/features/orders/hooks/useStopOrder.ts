"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { stopCustomerOrder } from "@/features/account/api/customerOrders.service";
import { stopOrderAsGuest, type TrackingProof } from "@/features/tracking/api/orderTracking.service";
import { ApiClientError } from "@/lib/api/apiError";
import type { StoreSchema } from "@/lib/api/storeApi";
import { formatOrderDate } from "../utils/orderStatus";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";

export type StopRequest = StoreSchema<"StorefrontStopRequestDto">;

/** Whose order it is: the signed-in customer's own, or a guest's with their proof. */
export type StopOrderTarget =
  | { orderId: string }
  | { orderNumber: string; proof: TrackingProof };

/**
 * "I no longer want this order": an order that can no longer be cancelled online and has not
 * arrived. It tells our team, who cancel it or ask the courier to stop the parcel; it cancels
 * nothing itself. The server says when the button shows (`stopRequest.canAsk`), once per order.
 */
export function useStopOrder(target: StopOrderTarget, stopRequest: StopRequest | null | undefined) {
  const queryClient = useQueryClient();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const mutation = useMutation({
    mutationFn: () =>
      "proof" in target ? stopOrderAsGuest(target.orderNumber, target.proof) : stopCustomerOrder(target.orderId),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["customer-order-detail"] });
      void queryClient.invalidateQueries({ queryKey: ["order-tracking"] });
    },
  });
  const askedAt = mutation.data?.askedAt ?? stopRequest?.askedAt ?? null;
  const tooLate = mutation.error instanceof ApiClientError && mutation.error.code === "STOP_REQUEST_NOT_ALLOWED";
  return {
    ask: () => mutation.mutate(),
    asking: mutation.isPending,
    askedOn: askedAt ? formatOrderDate(askedAt, { locale, timeZone }) : null,
    canAsk: !askedAt && !tooLate && stopRequest?.canAsk === true,
    error: mutation.isError ? (tooLate ? ("tooLate" as const) : ("failed" as const)) : null,
  };
}
