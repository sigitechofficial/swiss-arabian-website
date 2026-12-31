/**
 * What every ad pixel (Meta, TikTok, Snap) shares: when it may run, the waiting line while the
 * market's pixel id is being read, and what may be said about products and searches. Each pixel's
 * own file only knows that company's script and names.
 */
import { hasConsent } from "@/lib/consent/consent";
import { stripLocalePrefix } from "@/lib/i18n/localePath";

/** One product in an event. `unitPrice` is for one unit, in the event's currency. */
export type AdItem = { sku?: string | null; quantity?: number; unitPrice?: number | null };

/** A product that can be named to an ad company: it has a SKU. */
export type AdLine = { sku: string; quantity: number; unitPrice?: number | null };

/** Events kept while the market's pixel id is still being read; more than a page ever sends. */
const PENDING_LIMIT = 20;

/**
 * Pages whose address can carry a token, an email or an order's private link (a pixel sends the
 * page address with every event, so nothing is sent from them).
 */
const PRIVATE_SEGMENTS = new Set([
  "account",
  "early-access",
  "forgot-password",
  "login",
  "newsletter",
  "preview",
  "r",
  "register",
  "reset-password",
  "review",
  "search-alerts",
  "stock-alerts",
  "track",
  "unsubscribe",
  "verify",
]);
const PRIVATE_QUERY = /[?&](token|orderAccessToken|code|email|key|signature|secret)=/i;

export function isPrivatePage(pathname: string, search: string): boolean {
  const first = stripLocalePrefix(pathname || "/").split("/").filter(Boolean)[0];
  return (first != null && PRIVATE_SEGMENTS.has(first)) || PRIVATE_QUERY.test(search);
}

/** The shopper allows marketing cookies and this page's address may be seen by an ad company. */
export function adPixelAllowed(): boolean {
  if (typeof window === "undefined" || !hasConsent("marketing")) return false;
  return !isPrivatePage(window.location.pathname, window.location.search);
}

export function createAdPixel<Event>(vendor: {
  /** Loads the company's script (once) and starts this pixel id. Called once for each id. */
  start: (pixelId: string) => void;
  send: (pixelId: string, event: Event) => void;
  /** The shopper allows marketing cookies. */
  grant?: () => void;
  /** The shopper refused marketing cookies after the pixel had started. */
  revoke?: () => void;
}) {
  /** null = the market has none; undefined = not read yet. */
  let marketPixelId: string | null | undefined;
  let pending: Event[] = [];
  const started = new Set<string>();

  /**
   * The market's pixel id and the shopper's choice as they are now. Loads the pixel when both allow
   * it.
   */
  function configure(pixelId: string | null): void {
    if (typeof window === "undefined") return;
    marketPixelId = pixelId;
    if (!pixelId) {
      pending = [];
      return;
    }
    if (!hasConsent("marketing")) {
      pending = [];
      if (started.size > 0) vendor.revoke?.();
      return;
    }
    if (!adPixelAllowed()) return;
    if (!started.has(pixelId)) {
      vendor.start(pixelId);
      started.add(pixelId);
    }
    vendor.grant?.();
    const waiting = pending;
    pending = [];
    for (const event of waiting) vendor.send(pixelId, event);
  }

  /** True when the event was sent or waits for the pixel id; false when nothing may be sent. */
  function track(event: Event): boolean {
    if (!adPixelAllowed() || marketPixelId === null) return false;
    if (marketPixelId && started.has(marketPixelId)) vendor.send(marketPixelId, event);
    else if (marketPixelId) {
      // Not started yet (the settings were read on a private page, or before the choice): start now.
      pending.push(event);
      configure(marketPixelId);
    } else if (pending.length < PENDING_LIMIT) pending.push(event);
    return true;
  }

  return {
    configure,
    track,
    /** True when the market has a pixel and it may be used on this page. */
    active: (): boolean => Boolean(marketPixelId) && adPixelAllowed(),
    /** Tests only. */
    reset(): void {
      marketPixelId = undefined;
      pending = [];
      started.clear();
    },
  };
}

/** Adds a third-party script to the page. */
export function addScript(src: string): void {
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

export function sellable(items: AdItem[]): AdLine[] {
  return items.flatMap((item) => {
    const sku = item.sku?.trim();
    const quantity = item.quantity ?? 1;
    return sku && quantity > 0 ? [{ sku, quantity, unitPrice: item.unitPrice }] : [];
  });
}

export function lineCount(lines: AdLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/** The sum of the lines' prices, only when every line has one. */
export function linesValue(lines: AdLine[]): number | null {
  if (lines.some((line) => line.unitPrice == null || !Number.isFinite(line.unitPrice))) return null;
  return lines.reduce((sum, line) => sum + (line.unitPrice as number) * line.quantity, 0);
}

export function roundAmount(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** An amount with its currency, or nothing: neither is ever guessed. */
export function money(
  value: number | null | undefined,
  currency: string | null | undefined,
): { amount: number; currency: string } | null {
  return currency && value != null && Number.isFinite(value) && value > 0
    ? { amount: roundAmount(value), currency }
    : null;
}

/** A confirmed order's total can be reported when it is a real amount in a known currency. */
export function orderTotalKnown(value: number, currency: string): boolean {
  return Boolean(currency) && Number.isFinite(value) && value >= 0;
}

/** Words that look like an email address or a phone number are not sent. */
const PERSONAL_SEARCH = /@|\d[\d\s()+-]{6,}\d/;

export function searchWords(term: string): string | null {
  const words = term.trim();
  return words && !PERSONAL_SEARCH.test(words) ? words : null;
}
