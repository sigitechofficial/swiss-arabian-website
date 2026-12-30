import { afterEach, describe, expect, it, vi } from "vitest";

let analytics = true;
vi.mock("@/lib/consent/consent", () => ({ hasConsent: () => analytics }));

import {
  configureGoogleEvents,
  googleAddToCart,
  googlePurchase,
  googleViewItem,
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
    googlePurchase("order-1", [{ sku: "A1", quantity: 2, unitPrice: 5 }], 12, "AED");
    expect(window.dataLayer?.at(-1)).toEqual({
      event: "purchase",
      ecommerce: {
        transaction_id: "order-1",
        value: 12,
        currency: "AED",
        items: [{ item_id: "A1", quantity: 2, price: 5 }],
      },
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
