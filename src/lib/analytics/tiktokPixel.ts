/**
 * TikTok Pixel: ad measurement for TikTok.
 *
 * Runs only when the address's market has a Pixel id (admin switchboard "TikTok Pixel") **and** the
 * shopper allows marketing cookies (`adPixel.ts`). Sends only the events named in this file, under
 * TikTok's own names. The content id is the SKU; an item without one is not sent under another id,
 * and no price or currency is guessed. No email or phone number is given to it: keep "automatic
 * advanced matching" off in TikTok Events Manager.
 */
import {
  addScript,
  createAdPixel,
  linesValue,
  money,
  orderTotalKnown,
  roundAmount,
  searchWords,
  sellable,
  type AdItem,
  type AdLine,
} from "./adPixel";

export const TIKTOK_PIXEL_SCRIPT_URL = "https://analytics.tiktok.com/i18n/pixel/events.js";

/** The methods TikTok's script replays from the queue. */
const METHODS = [
  "page",
  "track",
  "identify",
  "instances",
  "debug",
  "on",
  "off",
  "once",
  "ready",
  "alias",
  "group",
  "enableCookie",
  "disableCookie",
];

type Method = (...args: unknown[]) => void;
/** One pixel id's own calls. */
type TtqInstance = unknown[] & { page: Method; track: Method; _u?: string };
type Ttq = TtqInstance & {
  load: (pixelId: string) => void;
  instance: (pixelId: string) => TtqInstance;
  _i?: Record<string, TtqInstance>;
  _t?: Record<string, number>;
  _o?: Record<string, object>;
};

declare global {
  interface Window {
    ttq?: Ttq;
    TiktokAnalyticsObject?: string;
  }
}

type TiktokEvent = { name: "PageView" | string; params?: Record<string, unknown>; eventId?: string };

/** Until the script arrives, a call is kept as `[method, ...arguments]`. */
function queueing(target: unknown[]): TtqInstance {
  const methods = target as unknown as Record<string, Method>;
  for (const name of METHODS) {
    methods[name] = (...args: unknown[]) => {
      target.push([name, ...args]);
    };
  }
  return target as TtqInstance;
}

/** TikTok's loader stub, as its base code builds it. */
function ensureTtq(): Ttq {
  if (window.ttq) return window.ttq;
  window.TiktokAnalyticsObject = "ttq";
  const ttq = queueing([]) as Ttq;
  ttq.instance = (pixelId) => queueing(ttq._i?.[pixelId] ?? []);
  ttq.load = (pixelId) => {
    const instance = [] as unknown as TtqInstance;
    instance._u = TIKTOK_PIXEL_SCRIPT_URL;
    (ttq._i ??= {})[pixelId] = instance;
    (ttq._t ??= {})[pixelId] = Date.now();
    (ttq._o ??= {})[pixelId] = {};
    addScript(`${TIKTOK_PIXEL_SCRIPT_URL}?sdkid=${encodeURIComponent(pixelId)}&lib=ttq`);
  };
  window.ttq = ttq;
  return ttq;
}

const pixel = createAdPixel<TiktokEvent>({
  start(pixelId) {
    ensureTtq().load(pixelId);
  },
  send(pixelId, event) {
    // Only this market's pixel, never one a tag manager added to the page.
    const instance = ensureTtq().instance(pixelId);
    if (event.name === "PageView") instance.page();
    else instance.track(event.name, event.params, ...(event.eventId ? [{ event_id: event.eventId }] : []));
  },
});

export const configureTiktokPixel = pixel.configure;
/** The market has a TikTok Pixel and it may be used on this page. */
export const tiktokPixelActive = pixel.active;

const track = (name: string, params?: Record<string, unknown>, eventId?: string) =>
  pixel.track({ name, params, eventId });

/** `value` and `currency` together, or neither. */
function valueFields(value: number | null | undefined, currency: string | null | undefined) {
  const known = money(value, currency);
  return known ? { value: known.amount, currency: known.currency } : {};
}

function content(lines: AdLine[]) {
  return {
    content_type: "product",
    content_ids: lines.map((line) => line.sku),
    contents: lines.map((line) => ({ content_id: line.sku, quantity: line.quantity })),
  };
}

export function tiktokPageView(): boolean {
  return track("PageView");
}

export function tiktokViewContent(item: AdItem, currency: string | null | undefined): boolean {
  const lines = sellable([item]);
  if (lines.length === 0) return false;
  return track("ViewContent", { ...content(lines), ...valueFields(item.unitPrice, currency) });
}

export function tiktokAddToCart(items: AdItem[], currency: string | null | undefined): boolean {
  const lines = sellable(items);
  if (lines.length === 0) return false;
  return track("AddToCart", { ...content(lines), ...valueFields(linesValue(lines), currency) });
}

export function tiktokInitiateCheckout(
  items: AdItem[],
  value: number | null | undefined,
  currency: string | null | undefined,
): boolean {
  const lines = sellable(items);
  if (lines.length === 0) return false;
  return track("InitiateCheckout", { ...content(lines), ...valueFields(value, currency) });
}

export function tiktokSearch(term: string): boolean {
  const words = searchWords(term);
  return words ? track("Search", { search_string: words }) : false;
}

/** A website form was sent: which one, nothing of what was written in it. */
export function tiktokFormSent(formKey: string): boolean {
  return track("SubmitForm", { description: formKey });
}

/** A confirmed order. `orderId` is the event id, so a report from the server counts once. */
export function tiktokPurchase(orderId: string, items: AdItem[], value: number, currency: string): boolean {
  if (!orderTotalKnown(value, currency)) return false;
  const lines = sellable(items);
  return track(
    "Purchase",
    { ...(lines.length > 0 ? content(lines) : {}), value: roundAmount(value), currency },
    orderId,
  );
}

/** Tests only. */
export function resetTiktokPixelForTests(): void {
  pixel.reset();
  if (typeof window !== "undefined") {
    delete window.ttq;
    delete window.TiktokAnalyticsObject;
  }
}
