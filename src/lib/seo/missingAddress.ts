import { apiPost } from "@/lib/api/apiClient";
import { withoutMarketSegment } from "@/lib/site/marketLink";

// Told once per page load: drawing the page again is not another visit.
const told = new Set<string>();

/**
 * Where the visitor came from: the other website's name, "own" for a link on this website, or
 * nothing when the browser does not say. `document.referrer` belongs to the first page of the visit,
 * so an address opened from within the shop is always our own link.
 */
function cameFrom(): string | undefined {
  const first = performance.getEntriesByType("navigation")[0]?.name;
  if (first && new URL(first).pathname !== window.location.pathname) return "own";
  if (!document.referrer) return undefined;
  const host = new URL(document.referrer).hostname;
  return host === window.location.hostname ? "own" : host;
}

/**
 * Counts an address that does not exist for the shop's staff (UAE-G1654). Only the address without its
 * "?…" and the other website's name: nothing about the visitor, so it needs no consent.
 */
export function reportMissingAddress(pathname: string, zoneCode: string): void {
  const key = `${zoneCode} ${pathname}`;
  if (told.has(key)) return;
  told.add(key);
  let source: string | undefined;
  try {
    source = cameFrom();
  } catch {
    // An address of another kind (an app, a file): unknown.
  }
  apiPost(
    "/storefront/website/missing-address",
    { path: withoutMarketSegment(pathname), zoneCode, ...(source ? { source } : {}) },
    { skipAuth: true, keepalive: true },
  ).catch(() => {
    // The visitor's page does not depend on it.
  });
}
