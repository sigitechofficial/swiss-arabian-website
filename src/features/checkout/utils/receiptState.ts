/**
 * What an order confirmation says about the receipt (D140), both brands: "emailed" only when the
 * platform sends the confirmation email; "inbox" when it does but this page has no address to name;
 * "none" when no email goes out (order emails off for the market, no website address for the brand
 * yet, no email on the order): never "we've emailed your receipt" then.
 */
export function receiptState(order: {
  receiptEmail?: { willSend: boolean } | null;
  customer?: { email?: string | null } | null;
}): "emailed" | "inbox" | "none" {
  if (order.receiptEmail?.willSend === false) return "none";
  return order.customer?.email ? "emailed" : "inbox";
}
