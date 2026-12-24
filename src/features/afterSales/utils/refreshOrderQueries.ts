import type { QueryClient } from "@tanstack/react-query";

/**
 * The order's own page, the order list and the tracking page say "Return requested" too: read them
 * again after a request is sent, cancelled or paid, so they never disagree with the request's card.
 */
export function refreshOrderQueries(queryClient: QueryClient): void {
  for (const key of ["customer-order-detail", "customer-orders", "order-tracking"]) {
    void queryClient.invalidateQueries({ queryKey: [key] });
  }
}
