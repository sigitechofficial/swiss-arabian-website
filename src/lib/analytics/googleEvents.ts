/**
 * The shop's shopping events for Google (GA4 names and shape), for the market's Tag Manager container
 * or GA4 property (`AnalyticsScripts`). GA4 and Google Ads tags in the container fire on these.
 *
 * Allowed by the **analytics** choice (the same one that loads the tag); whether advertising tags may use
 * them is Google consent mode's business, set from the marketing choice. The item id is the SKU, an item
 * without one is not sent, and no price or currency is guessed. Nothing about the shopper is sent.
 */
import { hasConsent } from "@/lib/consent/consent";
import { linesValue, money, orderTotalKnown, roundAmount, searchWords, sellable, type AdItem } from "./adPixel";

export type GoogleItem = AdItem & { name?: string | null };

type GoogleEvent =
  | { name: "search"; params: { search_term: string } }
  | { name: "generate_lead"; params: { form_id: string } }
  | { name: "view_item" | "add_to_cart" | "begin_checkout" | "purchase"; params: Record<string, unknown> };

/** Events kept until the page's tag is set up; more than a page ever sends. */
const PENDING_LIMIT = 20;

/** null = the market has neither; undefined = not set up on this page (yet). */
let tag: "gtm" | "ga4" | null | undefined;
let pending: GoogleEvent[] = [];

function send(event: GoogleEvent): void {
  const layer = (window.dataLayer = window.dataLayer ?? []);
  if (tag === "ga4") {
    // gtag commands must be pushed as an `arguments` object, not an array.
    const gtag = function (..._args: unknown[]) {
      // eslint-disable-next-line prefer-rest-params
      layer.push(arguments);
    };
    gtag("event", event.name, event.params);
  } else if (event.name === "search") {
    layer.push({ event: event.name, ...event.params });
  } else {
    // Clears the last event's items, so they are not merged into this one.
    layer.push({ ecommerce: null });
    layer.push({ event: event.name, ecommerce: event.params });
  }
}

/** The market's tag and the shopper's choice as they are now. Call after the tag's scripts are added. */
export function configureGoogleEvents(ids: { gtm: boolean; ga4: boolean }, analytics: boolean): void {
  if (typeof window === "undefined") return;
  if (!ids.gtm && !ids.ga4) tag = null;
  else tag = analytics ? (ids.gtm ? "gtm" : "ga4") : undefined;
  if (!tag) {
    if (tag === null || !analytics) pending = [];
    return;
  }
  const waiting = pending;
  pending = [];
  for (const event of waiting) send(event);
}

/** True when the event was sent or waits for the tag; false when nothing may be sent. */
function track(event: GoogleEvent): boolean {
  if (typeof window === "undefined" || tag === null || !hasConsent("analytics")) return false;
  if (tag) send(event);
  else if (pending.length < PENDING_LIMIT) pending.push(event);
  return true;
}

function googleItems(items: GoogleItem[], currency: string | null | undefined) {
  return items.flatMap((item) =>
    sellable([item]).map((line) => {
      const price = money(line.unitPrice, currency);
      return {
        item_id: line.sku,
        ...(item.name ? { item_name: item.name } : {}),
        quantity: line.quantity,
        ...(price ? { price: price.amount } : {}),
      };
    }),
  );
}

/** `value` and `currency` together, or neither. */
function valueFields(value: number | null | undefined, currency: string | null | undefined) {
  const known = money(value, currency);
  return known ? { value: known.amount, currency: known.currency } : {};
}

function lineEvent(
  name: "view_item" | "add_to_cart",
  items: GoogleItem[],
  currency: string | null | undefined,
): boolean {
  const lines = googleItems(items, currency);
  if (lines.length === 0) return false;
  return track({ name, params: { ...valueFields(linesValue(sellable(items)), currency), items: lines } });
}

export function googleViewItem(item: GoogleItem, currency: string | null | undefined): boolean {
  return lineEvent("view_item", [item], currency);
}

export function googleAddToCart(items: GoogleItem[], currency: string | null | undefined): boolean {
  return lineEvent("add_to_cart", items, currency);
}

export function googleBeginCheckout(
  items: GoogleItem[],
  value: number | null | undefined,
  currency: string | null | undefined,
): boolean {
  const lines = googleItems(items, currency);
  if (lines.length === 0) return false;
  return track({ name: "begin_checkout", params: { ...valueFields(value, currency), items: lines } });
}

export function googleSearch(term: string): boolean {
  const words = searchWords(term);
  return words ? track({ name: "search", params: { search_term: words } }) : false;
}

/** A website form was sent (`formKey`: which one). Nothing of what was written in it. */
export function googleFormSent(formKey: string): boolean {
  return track({ name: "generate_lead", params: { form_id: formKey } });
}

/** A confirmed order. `orderId` is the transaction id, so Google counts one sale. */
export function googlePurchase(orderId: string, items: GoogleItem[], value: number, currency: string): boolean {
  if (!orderTotalKnown(value, currency)) return false;
  return track({
    name: "purchase",
    params: {
      transaction_id: orderId,
      value: roundAmount(value),
      currency,
      items: googleItems(items, currency),
    },
  });
}

/** Tests only. */
export function resetGoogleEventsForTests(): void {
  tag = undefined;
  pending = [];
}
