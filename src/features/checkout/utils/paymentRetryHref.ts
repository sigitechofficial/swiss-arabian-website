const RETRY_PAGE = "/checkout/payment/cancel";
const RETRY_NOW = "retry";

/**
 * Where a "Try again" / "Retry payment" button leads after a payment that did not go through: the
 * retry page, which then opens the payment itself instead of asking for a second click. Links that
 * mean "cancel" or "pay another way" go to the page without this mark.
 */
export function retryNowHref(orderId?: string | null): string {
  const query = new URLSearchParams();
  if (orderId) query.set("orderId", orderId);
  query.set(RETRY_NOW, "1");
  return `${RETRY_PAGE}?${query.toString()}`;
}

export function asksToRetryNow(query: { get(name: string): string | null }): boolean {
  return query.get(RETRY_NOW) === "1";
}

/** Takes the mark off the address, so Back or a refresh shows the page and never pays again by itself. */
export function forgetRetryNow(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(RETRY_NOW)) return;
  url.searchParams.delete(RETRY_NOW);
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}
