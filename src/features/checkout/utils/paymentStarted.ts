/**
 * Orders whose payment the server says it started (641). A card form is opened before the order exists, so the card could be
 * sent for an order no payment of ours belongs to: the money would have no order. No form sends a card before this.
 * Kept per tab, in memory and for a reload in the session.
 */
const KEY = "sa_payment_started_for";
const started = new Set<string>();

export function notePaymentStarted(orderId: string): void {
  started.add(orderId);
  try {
    sessionStorage.setItem(KEY, orderId);
  } catch {
    // Storage blocked: this page still knows.
  }
}

export function paymentStartedFor(orderId: string | null | undefined): boolean {
  if (!orderId) return false;
  if (started.has(orderId)) return true;
  try {
    return sessionStorage.getItem(KEY) === orderId;
  } catch {
    return false;
  }
}
