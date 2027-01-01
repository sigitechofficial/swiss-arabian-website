"use client";

import { useEffect, useRef } from "react";
import { retryNowHref } from "../utils/paymentRetryHref";
import { receiptState } from "../utils/receiptState";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { orderProgressStep, type CustomerOrderState, type StoppedOrderKind } from "@/features/orders/utils/orderStatus";
import { trackPromotion } from "@/features/promotions/utils/promotionAnalytics";
import { takeBagFromServer } from "@/features/cart/api/applyServerCart";
import { getOrder, pollUntilPaymentSettles } from "../api/orders.service";
import type { OrderAddressSummary, OrderResponse } from "../types/checkout";
import { useAdPurchase } from "@/lib/analytics/useAdEvents";
import { appliedCouponCodes } from "@/features/promotions/types/promotions";

export type OrderPaymentState = "success" | "pending" | "failed";

export function orderPaymentState(status?: string | null): OrderPaymentState {
  const s = status?.toUpperCase() ?? "";
  // A refund (partial or full) only happens after the payment was confirmed.
  if (s === "PAID" || s === "AUTHORIZED" || s === "PARTIALLY_REFUNDED" || s === "REFUNDED") {
    return "success";
  }
  if (s === "FAILED" || s === "DECLINED" || s === "CANCELLED") return "failed";
  return "pending";
}

/** An order that is over for its customer: cancelled, or its money is going (or went) back. */
export type EndedOrderKind = Extract<StoppedOrderKind, "CANCELLED" | "REFUND_PENDING" | "REFUNDED">;

/**
 * Whether the order ended after it was placed. The page's address keeps working after checkout, so
 * a cancelled order must not read "Your order is confirmed", nor offer to pay for it.
 */
export function endedOrderKind(state?: Pick<CustomerOrderState, "stopped"> | null): EndedOrderKind | null {
  const stopped = state?.stopped;
  return stopped === "CANCELLED" || stopped === "REFUND_PENDING" || stopped === "REFUNDED" ? stopped : null;
}

/** Cash on delivery has no gateway step to wait for. */
export function paysOffline(method: OrderResponse["selectedPaymentMethod"] | null | undefined): boolean {
  return /\bcod\b|cash/i.test(`${method?.providerCode ?? ""} ${method?.methodCode ?? ""}`);
}

export function sameOrderAddress(a?: OrderAddressSummary, b?: OrderAddressSummary): boolean {
  if (!a || !b) return false;
  return (
    a.fullName === b.fullName &&
    a.address1 === b.address1 &&
    a.city === b.city &&
    a.countryCode === b.countryCode
  );
}

/** What the confirmation page shows for a placed order, derived from the frozen order. */
export function orderConfirmationDetails(order: OrderResponse, state: OrderPaymentState) {
  const shippingAddress = order.addresses?.find((a) => a.addressType === "SHIPPING");
  const billingAddress = order.addresses?.find((a) => a.addressType === "BILLING");
  const firstName = (order.customer?.fullName ?? shippingAddress?.fullName ?? "").trim().split(/\s+/)[0];
  const isGuest = Boolean(order.customer?.isGuest);
  const ended = endedOrderKind(order.customerState);
  const rawStep = orderProgressStep(order.customerState);
  // A just-paid order can still read PAYMENT_PENDING for a moment — never show it behind "Confirmed".
  const currentStep = state === "success" ? Math.max(rawStep, 1) : rawStep;
  return {
    shippingAddress,
    billingAddress,
    billingSameAsShipping: sameOrderAddress(shippingAddress, billingAddress),
    firstName,
    email: order.customer?.email ?? null,
    /** What the page says about the receipt (D140): `receiptState`. */
    receipt: receiptState(order),
    isGuest,
    retryHref: `/checkout/payment/cancel?orderId=${encodeURIComponent(order.orderId)}`,
    /** The payment failed: this one opens the payment straight away. */
    retryNowHref: retryNowHref(order.orderId),
    trackHref: order.orderNumber
      ? isGuest
        ? `/track/${encodeURIComponent(order.orderNumber)}`
        : `/account/orders/${encodeURIComponent(order.orderId)}#tracking`
      : null,
    // Items removed since are shown as cancelled and not counted; a cancelled order keeps its count.
    itemCount: (order.lines.some((line) => !line.cancelled) ? order.lines.filter((line) => !line.cancelled) : order.lines).reduce(
      (sum, line) => sum + (Number.parseInt(line.quantity, 10) || 1),
      0,
    ),
    /** Set when the order was cancelled or refunded: the page says so instead of thanking for it. */
    ended,
    /** The order's own page, for an order that has nothing left to track. */
    orderHref: order.orderNumber
      ? isGuest
        ? `/track/${encodeURIComponent(order.orderNumber)}`
        : `/account/orders/${encodeURIComponent(order.orderId)}`
      : null,
    currentStep,
    showProgress: !ended && state !== "failed" && currentStep >= 0,
    /** Part of the total was paid by gift card, reward points or store credit: show how the rest was paid. */
    paidByOtherTenders:
      order.totals?.amountPayable != null &&
      (Number(order.totals?.giftCardApplied ?? 0) > 0 ||
        Number(order.totals?.loyaltyApplied ?? 0) > 0 ||
        Number(order.totals?.storeCreditApplied ?? 0) > 0 ||
        // The total was paid rounded down (KWD 10.125 → 10.120): show what was collected.
        Number(order.totals?.payableRounding ?? 0) < 0),
  };
}

/**
 * The order-confirmation page: loads the placed order and, while an online
 * payment still reads pending (gateways send the shopper back before the
 * webhook lands), polls payment status until it settles.
 */
export function useOrderConfirmation(orderId: string) {
  const searchParams = useSearchParams();
  const verify = searchParams.get("verify") === "1";

  const orderQuery = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => getOrder(orderId),
  });

  const loadedOrder = orderQuery.data;
  const payOffline = paysOffline(loadedOrder?.selectedPaymentMethod);
  // ST-22: the shopper sends the money from their bank; staff confirm it days later. Nothing to wait for here.
  const transfer = loadedOrder?.bankTransfer ?? null;

  // Gateways (Paymob, Stripe 3DS) send the shopper here straight after paying —
  // that proves nothing. While an online payment still reads pending, poll
  // payment-status until the webhook settles it (or we time out).
  const shouldPoll =
    Boolean(loadedOrder) &&
    !transfer &&
    (verify || (!endedOrderKind(loadedOrder?.customerState) && orderPaymentState(loadedOrder?.paymentStatus) === "pending"));

  const settle = useQuery({
    queryKey: ["order-payment-settle", orderId],
    queryFn: async () => {
      const settled = await pollUntilPaymentSettles(orderId);
      // A payment that arrived for an order read as cancelled can bring it back: read it again.
      if (endedOrderKind(loadedOrder?.customerState)) await orderQuery.refetch();
      return settled;
    },
    enabled: shouldPoll,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
  const polling = shouldPoll && !settle.data && !settle.isError;
  const purchaseSent = useRef(false);

  useEffect(() => {
    const placed = orderQuery.data;
    if (!placed || purchaseSent.current) return;
    if (orderPaymentState(settle.data?.status ?? placed.paymentStatus) !== "success") return;
    purchaseSent.current = true;
    trackPromotion("promotion_order_completed", { surface: "order" });
  }, [orderQuery.data, settle.data?.status]);

  const order = orderQuery.data;
  // Cash too is confirmed only when the shop says so (AUTHORIZED: it waits for its cash). An order that was never confirmed
  // read "confirmed" here and was cancelled an hour later (640).
  const paymentStatus = settle.data?.status ?? order?.paymentStatus;
  const state: OrderPaymentState = orderPaymentState(paymentStatus);

  useAdPurchase(
    order && state === "success" && !endedOrderKind(order.customerState)
      ? { ...order, coupons: appliedCouponCodes(order.promotions) }
      : null,
  );

  // UAE-G1235: the bag icon counted the ordered items on this page. Only two of the ways here
  // emptied the bag on the way; the server knows the bag after an order for all of them. Asked as
  // soon as the order is known (a bag still held for it is its lines, whether or not its payment is
  // still being confirmed) and again when its payment settles (the cart closes when it is paid).
  const bagTakenFor = useRef<string | null>(null);
  useEffect(() => {
    if (!order) return;
    const key = `${orderId}:${state}`;
    if (bagTakenFor.current === key) return;
    bagTakenFor.current = key;
    void takeBagFromServer(orderId, state === "failed");
  }, [order, orderId, state]);

  return {
    orderQuery,
    order,
    loading: orderQuery.isPending || polling,
    polling,
    failedToLoad: !orderQuery.isPending && (orderQuery.isError || !order),
    state,
    /** The newest known payment status: `orderPaymentStage` says what is true of it. */
    paymentStatus,
    payOffline,
    /** How to pay, while the order waits for its bank transfer. */
    transfer,
    details: order ? orderConfirmationDetails(order, state) : null,
    checking: settle.isFetching,
    checkAgain: () => {
      void settle.refetch();
      void orderQuery.refetch();
    },
  };
}
