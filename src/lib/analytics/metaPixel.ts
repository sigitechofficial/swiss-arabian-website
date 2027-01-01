/**
 * Meta Pixel: ad measurement for Instagram and Facebook.
 *
 * Runs only when the address's market has a Pixel id (admin switchboard "Meta Pixel") **and** the
 * shopper allows marketing cookies (`adPixel.ts`). Sends only the events named in this file: Meta's
 * automatic collection (button clicks, page data) and its own history tracking are switched off. The
 * content id is the SKU, the same id as in the market's Meta catalogue; an item without one is not
 * sent under another id, and no price or currency is guessed.
 */
import {
  addScript,
  createAdPixel,
  lineCount,
  linesValue,
  money,
  orderTotalKnown,
  roundAmount,
  searchWords,
  sellable,
  type AdItem,
  type AdLine,
} from "./adPixel";

export const META_PIXEL_SCRIPT_URL = "https://connect.facebook.net/en_US/fbevents.js";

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

type MetaEvent = { name: string; params: Record<string, unknown>; eventId?: string };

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
  addScript(META_PIXEL_SCRIPT_URL);
  return fbq;
}

const pixel = createAdPixel<MetaEvent>({
  start(pixelId) {
    const fbq = ensureFbq();
    fbq("set", "autoConfig", false, pixelId);
    fbq("init", pixelId);
  },
  send(pixelId, event) {
    const options = event.eventId ? [{ eventID: event.eventId }] : [];
    // trackSingle: only this market's Pixel, never one a tag manager added to the page.
    ensureFbq()("trackSingle", pixelId, event.name, event.params, ...options);
  },
  grant: () => ensureFbq()("consent", "grant"),
  revoke: () => window.fbq?.("consent", "revoke"),
});

export const configureMetaPixel = pixel.configure;
/** The market has a Meta Pixel and it may be used on this page. */
export const metaPixelActive = pixel.active;

const track = (name: string, params: Record<string, unknown>, eventId?: string) =>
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
    contents: lines.map((line) => ({ id: line.sku, quantity: line.quantity })),
  };
}

export function metaPageView(): boolean {
  return track("PageView", {});
}

export function metaViewContent(item: AdItem, currency: string | null | undefined): boolean {
  const lines = sellable([item]);
  if (lines.length === 0) return false;
  return track("ViewContent", { ...content(lines), ...valueFields(item.unitPrice, currency) });
}

export function metaAddToCart(items: AdItem[], currency: string | null | undefined): boolean {
  const lines = sellable(items);
  if (lines.length === 0) return false;
  return track("AddToCart", { ...content(lines), ...valueFields(linesValue(lines), currency) });
}

export function metaInitiateCheckout(
  items: AdItem[],
  value: number | null | undefined,
  currency: string | null | undefined,
): boolean {
  const lines = sellable(items);
  if (lines.length === 0) return false;
  return track("InitiateCheckout", {
    ...content(lines),
    num_items: lineCount(lines),
    ...valueFields(value, currency),
  });
}

export function metaSearch(term: string): boolean {
  const words = searchWords(term);
  return words ? track("Search", { search_string: words }) : false;
}

/** A website form was sent: which one, nothing of what was written in it. */
export function metaFormSent(formKey: string): boolean {
  return track("Lead", { content_category: "form", content_name: formKey });
}

/**
 * A confirmed order. `orderId` is the event id: the server's Purchase for the same order carries it
 * too, so Meta counts one sale. Sent even without SKUs: the sale and its amount still count.
 */
export function metaPurchase(orderId: string, items: AdItem[], value: number, currency: string): boolean {
  if (!orderTotalKnown(value, currency)) return false;
  const lines = sellable(items);
  return track(
    "Purchase",
    {
      ...(lines.length > 0 ? content(lines) : {}),
      num_items: lineCount(lines),
      value: roundAmount(value),
      currency,
    },
    orderId,
  );
}

/** Tests only. */
export function resetMetaPixelForTests(): void {
  pixel.reset();
  if (typeof window !== "undefined") {
    delete window.fbq;
    delete window._fbq;
  }
}
