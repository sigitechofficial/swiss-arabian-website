import { afterEach, describe, expect, it, vi } from "vitest";

let analytics = true;
vi.mock("@/lib/consent/consent", () => ({ hasConsent: () => analytics }));

import {
  configureGoogleEvents,
  googleAddPaymentInfo,
  googleAddShippingInfo,
  googleAddToCart,
  googleBeginCheckout,
  googlePurchase,
  googleRemoveFromCart,
  googleSelectItem,
  googleViewCart,
  googleViewItem,
  googleViewItemList,
  resetGoogleEventsForTests,
} from "./googleEvents";

const gtm = { gtm: true, ga4: false };

afterEach(() => {
  resetGoogleEventsForTests();
  delete window.dataLayer;
  analytics = true;
});

describe("Google shopping events", () => {
  it("waits for the tag, then pushes the GA4 shape after clearing the last items", () => {
    expect(googleViewItem({ sku: "A1", unitPrice: 10, name: "Oud" }, "AED")).toBe(true);
    expect(window.dataLayer).toBeUndefined();
    configureGoogleEvents(gtm, true);
    expect(window.dataLayer).toEqual([
      { ecommerce: null },
      {
        event: "view_item",
        ecommerce: { value: 10, currency: "AED", items: [{ item_id: "A1", item_name: "Oud", quantity: 1, price: 10 }] },
      },
    ]);
  });

  it("sends an order once per call with its id as the transaction id", () => {
    configureGoogleEvents(gtm, true);
    googlePurchase("order-1", [{ sku: "A1", quantity: 2, unitPrice: 5 }], {
      value: 12,
      currency: "AED",
      tax: 0.57,
      shipping: 0,
      coupons: ["EID10", "VIP"],
    });
    expect(window.dataLayer?.at(-1)).toEqual({
      event: "purchase",
      ecommerce: {
        transaction_id: "order-1",
        value: 12,
        currency: "AED",
        tax: 0.57,
        shipping: 0,
        coupon: "EID10,VIP",
        items: [{ item_id: "A1", quantity: 2, price: 5 }],
      },
    });
  });

  it("leaves out a tax, delivery fee or code the order does not state", () => {
    configureGoogleEvents(gtm, true);
    googlePurchase("order-2", [{ sku: "A1", unitPrice: 5 }], { value: 5, currency: "AED", tax: null, shipping: NaN, coupons: [] });
    const { ecommerce } = window.dataLayer?.at(-1) as { ecommerce: object };
    expect(Object.keys(ecommerce)).toEqual(["transaction_id", "value", "currency", "items"]);
  });

  it("sends a list with each product's place, and the product opened from it", () => {
    configureGoogleEvents(gtm, true);
    const list = { id: "oud", name: "Oud" };
    googleViewItemList(list, [
      { item: { sku: "A1", name: "One" }, index: 0 },
      { item: { sku: null, name: "No SKU" }, index: 1 },
      { item: { sku: "A3" }, index: 2 },
    ]);
    expect(window.dataLayer?.at(-1)).toEqual({
      event: "view_item_list",
      ecommerce: {
        item_list_id: "oud",
        item_list_name: "Oud",
        items: [{ item_id: "A1", item_name: "One", index: 0 }, { item_id: "A3", index: 2 }],
      },
    });
    googleSelectItem(list, { sku: "A3" }, 2);
    expect(window.dataLayer?.at(-1)).toEqual({
      event: "select_item",
      ecommerce: { item_list_id: "oud", item_list_name: "Oud", items: [{ item_id: "A3", index: 2 }] },
    });
  });

  it("splits a list longer than GA4 reads in one event", () => {
    configureGoogleEvents(gtm, true);
    googleViewItemList({ id: "all" }, Array.from({ length: 201 }, (_, index) => ({ item: { sku: `S${index}` }, index })));
    const sizes = (window.dataLayer as { event?: string; ecommerce?: { items: unknown[] } }[])
      .filter((row) => row.event === "view_item_list")
      .map((row) => row.ecommerce?.items.length);
    expect(sizes).toEqual([200, 1]);
  });

  it("sends the bag and checkout steps with their value, codes and chosen method", () => {
    configureGoogleEvents(gtm, true);
    const items = [{ sku: "A1", quantity: 1, unitPrice: 10 }];
    const details = { value: 25, currency: "AED", coupons: ["EID10"] };
    const last = () => window.dataLayer?.at(-1);
    const common = { value: 25, currency: "AED", coupon: "EID10", items: [{ item_id: "A1", quantity: 1, price: 10 }] };
    googleViewCart(items, details);
    expect(last()).toEqual({ event: "view_cart", ecommerce: common });
    googleBeginCheckout(items, details);
    expect(last()).toEqual({ event: "begin_checkout", ecommerce: common });
    googleAddShippingInfo(items, details, "STANDARD");
    expect(last()).toEqual({ event: "add_shipping_info", ecommerce: { ...common, shipping_tier: "STANDARD" } });
    googleAddPaymentInfo(items, details, "COD");
    expect(last()).toEqual({ event: "add_payment_info", ecommerce: { ...common, payment_type: "COD" } });
    googleAddPaymentInfo(items, details, null);
    expect(last()).toEqual({ event: "add_payment_info", ecommerce: common });
    googleRemoveFromCart(items, "AED");
    expect(last()).toEqual({
      event: "remove_from_cart",
      ecommerce: { value: 10, currency: "AED", items: common.items },
    });
  });

  it("uses gtag when the market has GA4 without Tag Manager", () => {
    configureGoogleEvents({ gtm: false, ga4: true }, true);
    googleAddToCart([{ sku: "A1" }], "AED");
    expect(Array.from(window.dataLayer?.at(-1) as ArrayLike<unknown>)).toEqual([
      "event",
      "add_to_cart",
      { items: [{ item_id: "A1", quantity: 1 }] },
    ]);
  });

  it("sends nothing without the analytics choice, without a tag, or without a SKU", () => {
    analytics = false;
    expect(googleViewItem({ sku: "A1" }, "AED")).toBe(false);
    analytics = true;
    configureGoogleEvents(gtm, true);
    expect(googleViewItem({ sku: " " }, "AED")).toBe(false);
    configureGoogleEvents({ gtm: false, ga4: false }, true);
    expect(googleViewItem({ sku: "A1" }, "AED")).toBe(false);
    expect(window.dataLayer).toBeUndefined();
  });
});
