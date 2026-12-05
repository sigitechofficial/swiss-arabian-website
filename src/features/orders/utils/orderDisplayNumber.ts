/**
 * The order number the shopper knows (UAE-G191). Orders brought over from the old Shopify store
 * keep a platform number as their key, but the shopper only ever saw the Shopify number
 * ("#SA42421"): the backend sends it as `displayNumber`. Links and lookups keep using
 * `orderNumber` / `orderId`; only what is shown changes.
 */
export function orderDisplayNumber(order: {
  orderNumber?: string | null;
  displayNumber?: string | null;
}): string | null {
  return order.displayNumber?.trim() || order.orderNumber || null;
}
