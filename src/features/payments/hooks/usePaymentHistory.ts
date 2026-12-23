"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { listOrders, type OrderSummaryApi } from "@/features/account/api/customerOrders.service";

export type PaymentFilter = "all" | "paid" | "pending" | "refunded";

/** The shopper's payment status when the money is collected on delivery (nothing paid yet). */
export const DUE_ON_DELIVERY = "DUE_ON_DELIVERY";

/**
 * The payment status the shopper sees: the order's own, except an order paid on delivery that is not
 * collected yet (the server says so), which is due on delivery and never "Paid" (its status is
 * AUTHORIZED, which for a card means the money is held).
 */
export function shopperPaymentStatus(order: Pick<OrderSummaryApi, "paymentStatus" | "paymentDueOnDelivery">): string {
  return order.paymentDueOnDelivery ? DUE_ON_DELIVERY : order.paymentStatus;
}

/** Which history tab a payment status belongs to. */
export function paymentFilterOf(status: string): PaymentFilter {
  switch (status.toUpperCase()) {
    case "PAID":
    case "AUTHORIZED":
    case "NOT_REQUIRED":
      return "paid";
    case "PENDING":
    case "FAILED":
    case DUE_ON_DELIVERY:
      return "pending";
    case "REFUNDED":
    case "PARTIALLY_REFUNDED":
      return "refunded";
    default:
      return "all";
  }
}

/**
 * Placed but unpaid: offer "Pay now". The backend decides it from the order state (the same
 * answer the orders list's Pay button uses); this page keeps no status rule of its own.
 */
export function orderNeedsPaying(order: OrderSummaryApi): boolean {
  return order.customerState.payable;
}

/** Payment history from the shopper's orders (the storefront has no saved-card API). */
export function usePaymentHistory() {
  const [filter, setFilter] = useState<PaymentFilter>("all");
  const query = useQuery({
    queryKey: ["customer-orders", "payments"],
    queryFn: () => listOrders({ limit: 50, offset: 0 }),
    staleTime: 60_000,
  });
  const rows = useMemo(() => {
    const orders = query.data?.items ?? [];
    if (filter === "all") return orders;
    return orders.filter((o) => paymentFilterOf(shopperPaymentStatus(o)) === filter);
  }, [query.data, filter]);
  return { query, filter, setFilter, rows, hasAny: Boolean(query.data?.items.length) };
}
