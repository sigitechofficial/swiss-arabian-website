/**
 * Meta Pixel: ad measurement for Instagram and Facebook.
 *
 * Runs only when the address's market has a Pixel id (admin switchboard "Meta Pixel") **and** the
 * shopper allows marketing cookies. Sends only the events named in this file: Meta's automatic
 * collection (button clicks, page data) and its own history tracking are switched off. The content
 * id is the SKU, the same id as in the market's Meta catalogue; an item without one is not sent
 * under another id, and no price or currency is guessed.
 */
import { hasConsent } from "@/lib/consent/consent";
import { stripLocalePrefix } from "@/lib/i18n/localePath";

export const META_PIXEL_SCRIPT_URL = "https://connect.facebook.net/en_US/fbevents.js";

/** One product in an event. `unitPrice` is for one unit, in the event's currency. */
export type MetaItem = { sku?: string | null; quantity?: number; unitPrice?: number | null };

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push?: unknown;
  loaded?: boolean;
  version?: string;
  disablePushState?: boolean;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

type PendingEvent = { name: string; params: Record<string, unknown>; eventId?: string };

/** Events kept while the market's Pixel id is still being read; more than a page ever sends. */
const PENDING_LIMIT = 20;

/**
 * Pages whose address can carry a token, an email or an order's private link (the Pixel sends the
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
  "stock-alerts",
  "track",
  "unsubscribe",
  "verify",
]);
const PRIVATE_QUERY = /[?&](token|orderAccessToken|code|email|key|signature|secret)=/i;

/** null = the market has none; undefined = not read yet. */
let marketPixelId: string | null | undefined;
let pending: PendingEvent[] = [];
const initialised = new Set<string>();

export function isPrivatePage(pathname: string, search: string): boolean {
  const first = stripLocalePrefix(pathname || "/").split("/").filter(Boolean)[0];
  return (first != null && PRIVATE_SEGMENTS.has(first)) || PRIVATE_QUERY.test(search);
}

function allowed(): boolean {
  if (typeof window === "undefined" || !hasConsent("marketing")) return false;
  return !isPrivatePage(window.location.pathname, window.location.search);
}

/** Meta's own loader stub: calls made before the script arrives wait in its queue. */
function ensureFbq(): Fbq {
  if (window.fbq) return window.fbq;
  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  }) as Fbq;
  fbq.queue = [];
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  // Page views of this single-page app are sent by us (never twice, never from a private page).
  fbq.disablePushState = true;
  window.fbq = fbq;
  window._fbq ??= fbq;
  const script = document.createElement("script");
  script.async = true;
  script.src = META_PIXEL_SCRIPT_URL;
  document.head.appendChild(script);
  return fbq;
}

function send(pixelId: string, event: PendingEvent): void {
  const options = event.eventId ? [{ eventID: event.eventId }] : [];
  // trackSingle: only this market's Pixel, never one a tag manager added to the page.
  ensureFbq()("trackSingle", pixelId, event.name, event.params, ...options);
}

/**
 * The market's Pixel id and the shopper's choice as they are now. Loads the Pixel when both allow
 * it, and tells an already loaded one to stop when marketing is refused.
 */
export function configureMetaPixel(pixelId: string | null): void {
  if (typeof window === "undefined") return;
  marketPixelId = pixelId;
  if (!pixelId) {
    pending = [];
    return;
  }
  if (!hasConsent("marketing")) {
    pending = [];
    if (initialised.size > 0) window.fbq?.("consent", "revoke");
    return;
  }
  if (!allowed()) return;
  const fbq = ensureFbq();
  if (!initialised.has(pixelId)) {
    fbq("set", "autoConfig", false, pixelId);
    fbq("init", pixelId);
    initialised.add(pixelId);
  }
  fbq("consent", "grant");
  const waiting = pending;
  pending = [];
  for (const event of waiting) send(pixelId, event);
}

/** True when the event was sent or waits for the Pixel id; false when nothing may be sent. */
function track(name: string, params: Record<string, unknown>, eventId?: string): boolean {
  if (!allowed() || marketPixelId === null) return false;
  const event = { name, params, eventId };
  if (marketPixelId && initialised.has(marketPixelId)) send(marketPixelId, event);
  else if (marketPixelId) {
    // Not started yet (the settings were read on a private page, or before the choice): start now.
    pending.push(event);
    configureMetaPixel(marketPixelId);
  } else if (pending.length < PENDING_LIMIT) pending.push(event);
  return true;
}

type Sellable = { sku: string; quantity: number; unitPrice?: number | null };

function sellable(items: MetaItem[]): Sellable[] {
  return items.flatMap((item) => {
    const sku = item.sku?.trim();
    const quantity = item.quantity ?? 1;
    return sku && quantity > 0 ? [{ sku, quantity, unitPrice: item.unitPrice }] : [];
  });
}

/** `value` and `currency` together, or neither. */
function valueFields(value: number | null | undefined, currency: string | null | undefined) {
  return currency && value != null && Number.isFinite(value) && value > 0
    ? { value: Math.round(value * 1000) / 1000, currency }
    : {};
}

/** The sum of the lines' prices, only when every line has one. */
function linesValue(lines: Sellable[]): number | null {
  if (lines.some((line) => line.unitPrice == null || !Number.isFinite(line.unitPrice))) return null;
  return lines.reduce((sum, line) => sum + (line.unitPrice as number) * line.quantity, 0);
}

function content(lines: Sellable[]) {
  return {
    content_type: "product",
    content_ids: lines.map((line) => line.sku),
    contents: lines.map((line) => ({ id: line.sku, quantity: line.quantity })),
  };
}

export function metaPageView(): boolean {
  return track("PageView", {});
}

export function metaViewContent(item: MetaItem, currency: string | null | undefined): boolean {
  const lines = sellable([item]);
  if (lines.length === 0) return false;
  return track("ViewContent", { ...content(lines), ...valueFields(item.unitPrice, currency) });
}

export function metaAddToCart(items: MetaItem[], currency: string | null | undefined): boolean {
  const lines = sellable(items);
  if (lines.length === 0) return false;
  return track("AddToCart", { ...content(lines), ...valueFields(linesValue(lines), currency) });
}

export function metaInitiateCheckout(
  items: MetaItem[],
  value: number | null | undefined,
  currency: string | null | undefined,
): boolean {
  const lines = sellable(items);
  if (lines.length === 0) return false;
  return track("InitiateCheckout", {
    ...content(lines),
    num_items: lines.reduce((sum, line) => sum + line.quantity, 0),
    ...valueFields(value, currency),
  });
}

/** Words that look like an email address or a phone number are not sent. */
const PERSONAL_SEARCH = /@|\d[\d\s()+-]{6,}\d/;

export function metaSearch(term: string): boolean {
  const words = term.trim();
  if (!words || PERSONAL_SEARCH.test(words)) return false;
  return track("Search", { search_string: words });
}

/**
 * A confirmed order. `orderId` is the event id: the server's Purchase for the same order carries it
 * too, so Meta counts one sale. Sent even without SKUs: the sale and its amount still count.
 */
export function metaPurchase(
  orderId: string,
  items: MetaItem[],
  value: number,
  currency: string,
): boolean {
  if (!currency || !Number.isFinite(value) || value < 0) return false;
  const lines = sellable(items);
  return track(
    "Purchase",
    {
      ...(lines.length > 0 ? content(lines) : {}),
      num_items: lines.reduce((sum, line) => sum + line.quantity, 0),
      value: Math.round(value * 1000) / 1000,
      currency,
    },
    orderId,
  );
}

function readCookie(name: string): string | undefined {
  const found = document.cookie.split("; ").find((part) => part.startsWith(`${name}=`));
  return found ? found.slice(name.length + 1) : undefined;
}

export type AdMeasurement = {
  marketingConsent: true;
  fbp?: string;
  fbc?: string;
  sourceUrl: string;
};

/**
 * What goes with an order so the server can report the same Purchase to Meta (Conversions API).
 * Undefined, so nothing is sent, unless the market has a Pixel and the shopper allows marketing
 * cookies.
 */
export function metaAdMeasurement(): AdMeasurement | undefined {
  if (!marketPixelId || !allowed()) return undefined;
  return {
    marketingConsent: true,
    fbp: readCookie("_fbp"),
    fbc: readCookie("_fbc"),
    sourceUrl: `${window.location.origin}${window.location.pathname}`,
  };
}

/** Tests only. */
export function resetMetaPixelForTests(): void {
  marketPixelId = undefined;
  pending = [];
  initialised.clear();
  if (typeof window !== "undefined") {
    delete window.fbq;
    delete window._fbq;
  }
}
