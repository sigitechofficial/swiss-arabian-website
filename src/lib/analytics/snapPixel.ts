/**
 * Snap Pixel: ad measurement for Snapchat.
 *
 * Runs only when the address's market has a Pixel id (admin switchboard "Snap Pixel") **and** the
 * shopper allows marketing cookies (`adPixel.ts`). Sends only the events named in this file, under
 * Snap's own names. The item id is the SKU; an item without one is not sent under another id, and no
 * price or currency is guessed. No email or phone number is given to it. `price` is the value of the
 * whole event, not of one unit.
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

export const SNAP_PIXEL_SCRIPT_URL = "https://sc-static.net/scevent.min.js";

type Snaptr = ((...args: unknown[]) => void) & {
  handleRequest?: (...args: unknown[]) => void;
  queue: unknown[][];
};

declare global {
  interface Window {
    snaptr?: Snaptr;
  }
}

type SnapEvent = { name: string; params: Record<string, unknown> };

/** Snap's loader stub: calls made before the script arrives wait in its queue. */
function ensureSnaptr(): Snaptr {
  if (window.snaptr) return window.snaptr;
  const snaptr = ((...args: unknown[]) => {
    if (snaptr.handleRequest) snaptr.handleRequest(...args);
    else snaptr.queue.push(args);
  }) as Snaptr;
  snaptr.queue = [];
  window.snaptr = snaptr;
  addScript(SNAP_PIXEL_SCRIPT_URL);
  return snaptr;
}

const pixel = createAdPixel<SnapEvent>({
  start(pixelId) {
    ensureSnaptr()("init", pixelId);
  },
  send(_pixelId, event) {
    ensureSnaptr()("track", event.name, event.params);
  },
});

export const configureSnapPixel = pixel.configure;
/** The market has a Snap Pixel and it may be used on this page. */
export const snapPixelActive = pixel.active;

const track = (name: string, params: Record<string, unknown> = {}) => pixel.track({ name, params });

/** `price` and `currency` together, or neither. */
function priceFields(value: number | null | undefined, currency: string | null | undefined) {
  const known = money(value, currency);
  return known ? { price: known.amount, currency: known.currency } : {};
}

function items(lines: AdLine[]) {
  return { item_ids: lines.map((line) => line.sku), number_items: lineCount(lines) };
}

export function snapPageView(): boolean {
  return track("PAGE_VIEW");
}

export function snapViewContent(item: AdItem, currency: string | null | undefined): boolean {
  const lines = sellable([item]);
  if (lines.length === 0) return false;
  return track("VIEW_CONTENT", { item_ids: [lines[0].sku], ...priceFields(item.unitPrice, currency) });
}

export function snapAddToCart(added: AdItem[], currency: string | null | undefined): boolean {
  const lines = sellable(added);
  if (lines.length === 0) return false;
  return track("ADD_CART", { ...items(lines), ...priceFields(linesValue(lines), currency) });
}

export function snapStartCheckout(
  checkoutItems: AdItem[],
  value: number | null | undefined,
  currency: string | null | undefined,
): boolean {
  const lines = sellable(checkoutItems);
  if (lines.length === 0) return false;
  return track("START_CHECKOUT", { ...items(lines), ...priceFields(value, currency) });
}

export function snapSearch(term: string): boolean {
  const words = searchWords(term);
  return words ? track("SEARCH", { search_string: words }) : false;
}

/** A website form was sent: which one, nothing of what was written in it. */
export function snapFormSent(formKey: string): boolean {
  return track("CUSTOM_EVENT_1", { event_tag: "form_sent", description: formKey });
}

/**
 * A confirmed order. `client_dedup_id` is the order id, so a report of the same order from the server
 * counts once.
 */
export function snapPurchase(orderId: string, bought: AdItem[], value: number, currency: string): boolean {
  if (!orderTotalKnown(value, currency)) return false;
  const lines = sellable(bought);
  return track("PURCHASE", {
    ...(lines.length > 0 ? items(lines) : {}),
    price: roundAmount(value),
    currency,
    transaction_id: orderId,
    client_dedup_id: orderId,
  });
}

/** Tests only. */
export function resetSnapPixelForTests(): void {
  pixel.reset();
  if (typeof window !== "undefined") delete window.snaptr;
}
