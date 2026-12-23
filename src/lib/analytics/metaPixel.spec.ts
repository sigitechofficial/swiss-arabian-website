import { beforeEach, describe, expect, it } from "vitest";
import {
  consentCategoriesInUse,
  resetConsentCacheForTests,
  setConsent,
  setMarketConsentRequired,
} from "@/lib/consent/consent";
import { reportBagAddition } from "@/features/cart/utils/metaBagEvent";
import type { ApiCart } from "@/features/cart/types/cart";
import {
  configureMetaPixel,
  isPrivatePage,
  metaAdMeasurement,
  META_PIXEL_SCRIPT_URL,
  metaAddToCart,
  metaPageView,
  metaPurchase,
  metaSearch,
  metaViewContent,
  resetMetaPixelForTests,
} from "./metaPixel";

const PIXEL = "544920484695641";
const scripts = () => document.querySelectorAll(`script[src="${META_PIXEL_SCRIPT_URL}"]`);
/** The calls waiting for Meta's script, which never loads in a test. */
const calls = () => window.fbq?.queue ?? [];
const events = () => calls().filter((call) => call[0] === "trackSingle");

beforeEach(() => {
  localStorage.clear();
  resetConsentCacheForTests();
  resetMetaPixelForTests();
  scripts().forEach((script) => script.remove());
  window.history.replaceState(null, "", "/products/amaali");
});

describe("Meta Pixel: when it may run", () => {
  it("loads nothing and sends nothing without marketing consent", () => {
    configureMetaPixel(PIXEL);
    expect(metaPageView()).toBe(false);
    setConsent({ analytics: true, marketing: false });
    configureMetaPixel(PIXEL);
    expect(metaViewContent({ sku: "SKU-1" }, "AED")).toBe(false);
    expect(scripts()).toHaveLength(0);
    expect(window.fbq).toBeUndefined();
  });

  it("sends nothing on a market without a Pixel id", () => {
    setConsent({ marketing: true });
    configureMetaPixel(null);
    expect(metaPageView()).toBe(false);
    expect(window.fbq).toBeUndefined();
  });

  it("starts with automatic collection and history tracking off, then sends what waited", () => {
    setConsent({ marketing: true });
    // A page's event before the settings were read.
    expect(metaPageView()).toBe(true);
    expect(window.fbq).toBeUndefined();
    configureMetaPixel(PIXEL);
    expect(scripts()).toHaveLength(1);
    expect(window.fbq?.disablePushState).toBe(true);
    expect(calls()).toEqual([
      ["set", "autoConfig", false, PIXEL],
      ["init", PIXEL],
      ["consent", "grant"],
      ["trackSingle", PIXEL, "PageView", {}],
    ]);
  });

  it("runs from the first page where the market does not require consent", () => {
    setMarketConsentRequired(false);
    configureMetaPixel(PIXEL);
    expect(metaPageView()).toBe(true);
    expect(events()).toHaveLength(1);
  });

  it("stops after a refusal, and the refusal removes Meta's cookies", () => {
    setConsent({ marketing: true });
    configureMetaPixel(PIXEL);
    document.cookie = "_fbp=fb.1.1.1; path=/";
    setConsent({ marketing: false });
    configureMetaPixel(PIXEL);
    expect(metaPageView()).toBe(false);
    expect(calls().at(-1)).toEqual(["consent", "revoke"]);
    expect(document.cookie).not.toContain("_fbp");
  });

  it("sends nothing from a page whose address is private", () => {
    setConsent({ marketing: true });
    configureMetaPixel(PIXEL);
    window.history.replaceState(null, "", "/ar/reset-password?token=abc");
    expect(metaPageView()).toBe(false);
    expect(events()).toHaveLength(0);
    expect(isPrivatePage("/track/SA-1", "")).toBe(true);
    expect(isPrivatePage("/search", "?email=a@b.com")).toBe(true);
    expect(isPrivatePage("/search", "?q=oud")).toBe(false);
  });

  it("makes the market's Pixel a marketing category the banner asks about", () => {
    const integrations = {
      analytics: null,
      insiderTag: null,
      metaPixel: { pixelId: PIXEL },
      onsiteMessages: false,
      firstPartyTracking: false,
    };
    expect(consentCategoriesInUse(integrations)).toEqual({ analytics: false, marketing: true });
  });
});

describe("Meta Pixel: what is sent", () => {
  beforeEach(() => {
    setConsent({ marketing: true });
    configureMetaPixel(PIXEL);
  });

  it("names a product by its SKU, with a value only when price and currency are known", () => {
    metaViewContent({ sku: "SKU-1", unitPrice: 120 }, "AED");
    metaViewContent({ sku: "SKU-2", unitPrice: 120 }, null);
    expect(metaViewContent({ sku: null, unitPrice: 120 }, "AED")).toBe(false);
    expect(events().map((call) => call[3])).toEqual([
      {
        content_type: "product",
        content_ids: ["SKU-1"],
        contents: [{ id: "SKU-1", quantity: 1 }],
        value: 120,
        currency: "AED",
      },
      { content_type: "product", content_ids: ["SKU-2"], contents: [{ id: "SKU-2", quantity: 1 }] },
    ]);
  });

  it("adds up the value of what went in the bag", () => {
    metaAddToCart([{ sku: "SKU-1", quantity: 2, unitPrice: 10.5 }], "AED");
    expect(events()[0]?.[3]).toMatchObject({ value: 21, currency: "AED" });
  });

  it("reports a bag addition with the server's SKU and price, and nothing the bag refused", () => {
    const cart = {
      currency: "AED",
      items: [{ cartItemId: "i-1", sku: "SKU-9", variantId: "v-1", unitPriceEstimate: "50.00" }],
    } as unknown as ApiCart;
    reportBagAddition(cart, [{ variantId: "v-1", quantity: 2 }]);
    reportBagAddition(cart, [{ sku: "SKU-GONE", quantity: 1 }]);
    expect(events()).toHaveLength(1);
    expect(events()[0]?.[2]).toBe("AddToCart");
    expect(events()[0]?.[3]).toMatchObject({ content_ids: ["SKU-9"], value: 100, currency: "AED" });
  });

  it("sends the order id as the event id of a purchase", () => {
    metaPurchase("order-1", [{ sku: "SKU-1", quantity: 2 }], 210, "AED");
    expect(events()[0]).toEqual([
      "trackSingle",
      PIXEL,
      "Purchase",
      {
        content_type: "product",
        content_ids: ["SKU-1"],
        contents: [{ id: "SKU-1", quantity: 2 }],
        num_items: 2,
        value: 210,
        currency: "AED",
      },
      { eventID: "order-1" },
    ]);
  });

  it("keeps search words that look like an email or a phone number to itself", () => {
    expect(metaSearch("someone@example.com")).toBe(false);
    expect(metaSearch("+971 50 123 4567")).toBe(false);
    expect(metaSearch("oud rose")).toBe(true);
    expect(events()).toHaveLength(1);
  });
});

describe("Meta Pixel: what goes with an order", () => {
  it("is nothing without marketing consent or without a Pixel on the market", () => {
    setConsent({ marketing: false });
    configureMetaPixel("1234567890");
    expect(metaAdMeasurement()).toBeUndefined();

    setConsent({ marketing: true });
    configureMetaPixel(null);
    expect(metaAdMeasurement()).toBeUndefined();
  });

  it("is Meta's cookies and the page address without its query", () => {
    setConsent({ marketing: true });
    configureMetaPixel("1234567890");
    document.cookie = "_fbp=fb.1.1596403881668.1116446470; path=/";
    window.history.replaceState(null, "", "/en/checkout?step=pay");
    expect(metaAdMeasurement()).toEqual({
      marketingConsent: true,
      fbp: "fb.1.1596403881668.1116446470",
      fbc: undefined,
      sourceUrl: `${window.location.origin}/en/checkout`,
    });
    document.cookie = "_fbp=; Max-Age=0; path=/";
    window.history.replaceState(null, "", "/");
  });
});
