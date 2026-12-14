/**
 * D170: gateways that save a card, take a subscription's first payment or run a renewal's bank check
 * on their own page (customerPaymentStep REDIRECT, e.g. Telr's hosted page, Paymob's checkout).
 *
 * The website sends the shopper there, and the gateway sends them back to the page they left, with
 * a marker saying which step they come back from. The page then asks the backend to read the result
 * from the gateway: the browser's return is never taken as the result.
 */
export type GatewayReturnKind = "checkout" | "card" | "authentication";

/** Query marker of a return from a gateway page (which step). */
export const GATEWAY_RETURN_PARAM = "gatewayReturn";
/** The card being saved (card replacement), so the page can confirm that card. */
export const GATEWAY_RETURN_CARD_PARAM = "gatewayCard";

const KINDS: ReadonlySet<string> = new Set<GatewayReturnKind>(["checkout", "card", "authentication"]);

/** The page to come back to: this page, with the return marker (and any earlier marker replaced). */
export function gatewayReturnUrl(
  kind: GatewayReturnKind,
  extra: { cardId?: string | null } = {},
  href: string = window.location.href,
): string {
  const url = new URL(href);
  url.hash = "";
  url.searchParams.delete(GATEWAY_RETURN_PARAM);
  url.searchParams.delete(GATEWAY_RETURN_CARD_PARAM);
  url.searchParams.set(GATEWAY_RETURN_PARAM, kind);
  if (extra.cardId) url.searchParams.set(GATEWAY_RETURN_CARD_PARAM, extra.cardId);
  return url.toString();
}

/** Which step the shopper comes back from, read from the page address; null when none. */
export function readGatewayReturn(search: string): { kind: GatewayReturnKind; cardId: string | null } | null {
  const params = new URLSearchParams(search);
  const kind = params.get(GATEWAY_RETURN_PARAM);
  if (!kind || !KINDS.has(kind)) return null;
  return { kind: kind as GatewayReturnKind, cardId: params.get(GATEWAY_RETURN_CARD_PARAM)?.trim() || null };
}

/** This page's address without the return marker (so a reload does not handle the return twice). */
export function withoutGatewayReturn(href: string): string {
  const url = new URL(href);
  url.searchParams.delete(GATEWAY_RETURN_PARAM);
  url.searchParams.delete(GATEWAY_RETURN_CARD_PARAM);
  return url.toString();
}

/** Drops the return marker from the address bar once the return was handled. */
export function clearGatewayReturn(): void {
  window.history.replaceState(window.history.state, "", withoutGatewayReturn(window.location.href));
}

/**
 * Sends the browser to the gateway's page. Only an absolute HTTPS address is followed (the backend
 * gives no other); false when there is none, and the caller says the payment step is unavailable.
 */
export function goToGatewayPage(
  redirectUrl: string | null | undefined,
  assign: (url: string) => void = (url) => window.location.assign(url),
): boolean {
  const raw = redirectUrl?.trim();
  if (!raw) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  assign(url.toString());
  return true;
}
