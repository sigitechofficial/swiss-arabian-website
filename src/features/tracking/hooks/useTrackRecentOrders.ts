"use client";

import { useQuery } from "@tanstack/react-query";
import { listOrders } from "@/features/account/api/customerOrders.service";
import { useAuthStore } from "@/stores/useAuthStore";

/**
 * A signed-in shopper's latest orders for `/track` (UAE-G716): they pick one instead of typing its
 * number. Guests see only the form.
 */
export function useTrackRecentOrders(limit = 5) {
  const bootstrapped = useAuthStore((s) => s.bootstrapped);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const query = useQuery({
    queryKey: ["customer-orders", "track-recent", limit],
    queryFn: () => listOrders({ limit, offset: 0 }),
    enabled: bootstrapped && isAuthenticated,
    retry: false,
  });
  const orders = (query.data?.items ?? []).filter((order) => Boolean(order.orderNumber));
  return { orders, loading: isAuthenticated && query.isPending };
}
