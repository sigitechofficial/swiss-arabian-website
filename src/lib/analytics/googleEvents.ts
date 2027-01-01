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

/** A product list: `id` stays the same in every language, `name` is what the page calls it. */
export type GoogleList = { id: string; name?: string | null };

/** What checkout says beside its items; each is left out when not known. */
export type GoogleCheckoutDetails = { value?: number | null; currency?: string | null; coupons?: string[] };

type ShoppingEventName =
  | "view_item_list"
  | "select_item"
  | "view_item"
  | "add_to_cart"
  | "remove_from_cart"
  | "view_cart"
  | "begin_checkout"
  | "add_shipping_info"
  | "add_payment_info"
  | "purchase";

type GoogleEvent =
  | { name: "search"; params: { search_term: string } }
  | { name: "generate_lead"; params: { form_id: string } }
  | { name: ShoppingEventName; params: Record<string, unknown> };

/** Events kept until the page's tag is set up; more than a page ever sends. */
const PENDING_LIMIT = 20;
/** GA4 reads at most 200 items of one event. */
const ITEMS_PER_EVENT = 200;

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
  name: "view_item" | "add_to_cart" | "remove_from_cart",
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

export function googleRemoveFromCart(items: GoogleItem[], currency: string | null | undefined): boolean {
  return lineEvent("remove_from_cart", items, currency);
}

function listFields(list: GoogleList) {
  return { item_list_id: list.id, ...(list.name ? { item_list_name: list.name } : {}) };
}

/** A list's products with their place in it (`index` counts from 0). */
function listItems(products: { item: GoogleItem; index: number }[]) {
  // No price: a card shows this shopper's price, which the list itself does not know.
  return products.flatMap(({ item, index }) =>
    sellable([item]).map((line) => ({
      item_id: line.sku,
      ...(item.name ? { item_name: item.name } : {}),
      index,
    })),
  );
}

/** Products of a list that came on the page; a long list goes in several events. */
export function googleViewItemList(list: GoogleList, products: { item: GoogleItem; index: number }[]): boolean {
  const items = listItems(products);
  let taken = false;
  for (let start = 0; start < items.length; start += ITEMS_PER_EVENT) {
    const part = items.slice(start, start + ITEMS_PER_EVENT);
    taken = track({ name: "view_item_list", params: { ...listFields(list), items: part } }) || taken;
  }
  return taken;
}

/** A product opened from a list. */
export function googleSelectItem(list: GoogleList, item: GoogleItem, index: number): boolean {
  const items = listItems([{ item, index }]);
  return items.length > 0 && track({ name: "select_item", params: { ...listFields(list), items } });
}

/** GA4 takes one coupon text; several codes are joined. */
function couponField(codes: string[] | undefined) {
  const known = (codes ?? []).map((code) => code.trim()).filter(Boolean);
  return known.length > 0 ? { coupon: known.join(",") } : {};
}

function checkoutEvent(
  name: "view_cart" | "begin_checkout" | "add_shipping_info" | "add_payment_info",
  items: GoogleItem[],
  { value, currency, coupons }: GoogleCheckoutDetails,
  extra: Record<string, string> = {},
): boolean {
  const lines = googleItems(items, currency);
  if (lines.length === 0) return false;
  return track({
    name,
    params: { ...valueFields(value, currency), ...couponField(coupons), ...extra, items: lines },
  });
}

export function googleViewCart(items: GoogleItem[], details: GoogleCheckoutDetails): boolean {
  return checkoutEvent("view_cart", items, details);
}

export function googleBeginCheckout(items: GoogleItem[], details: GoogleCheckoutDetails): boolean {
  return checkoutEvent("begin_checkout", items, details);
}

/** `shippingTier`: the delivery method's code, the same in every language. */
export function googleAddShippingInfo(
  items: GoogleItem[],
  details: GoogleCheckoutDetails,
  shippingTier: string | null | undefined,
): boolean {
  return checkoutEvent("add_shipping_info", items, details, shippingTier ? { shipping_tier: shippingTier } : {});
}

/** `paymentType`: the payment method's code; none when gift card, points or credit cover the order. */
export function googleAddPaymentInfo(
  items: GoogleItem[],
  details: GoogleCheckoutDetails,
  paymentType: string | null | undefined,
): boolean {
  return checkoutEvent("add_payment_info", items, details, paymentType ? { payment_type: paymentType } : {});
}

export function googleSearch(term: string): boolean {
  const words = searchWords(term);
  return words ? track({ name: "search", params: { search_term: words } }) : false;
}

/** A website form was sent (`formKey`: which one). Nothing of what was written in it. */
export function googleFormSent(formKey: string): boolean {
  return track({ name: "generate_lead", params: { form_id: formKey } });
}

/** A fee or tax as it is on the order: 0 is an answer, a missing or unreadable amount is left out. */
function amountField(name: "tax" | "shipping", value: number | null | undefined) {
  return value != null && Number.isFinite(value) && value >= 0 ? { [name]: roundAmount(value) } : {};
}

/** A confirmed order. `orderId` is the transaction id, so Google counts one sale. */
export function googlePurchase(
  orderId: string,
  items: GoogleItem[],
  order: { value: number; currency: string; tax?: number | null; shipping?: number | null; coupons?: string[] },
): boolean {
  if (!orderTotalKnown(order.value, order.currency)) return false;
  return track({
    name: "purchase",
    params: {
      transaction_id: orderId,
      value: roundAmount(order.value),
      currency: order.currency,
      ...amountField("tax", order.tax),
      ...amountField("shipping", order.shipping),
      ...couponField(order.coupons),
      items: googleItems(items, order.currency),
    },
  });
}

/** Tests only. */
export function resetGoogleEventsForTests(): void {
  tag = undefined;
  pending = [];
}
