import { beforeEach, describe, expect, it } from "vitest";
import {
  consentCategoriesInUse,
  resetConsentCacheForTests,
  setConsent,
} from "@/lib/consent/consent";
import {
  adAddToCart,
  adFormSent,
  adInitiateCheckout,
  adPageView,
  adPurchase,
  adSearch,
  adViewContent,
} from "./adEvents";
import { configureMetaPixel, resetMetaPixelForTests } from "./metaPixel";
import {
  configureSnapPixel,
  resetSnapPixelForTests,
  SNAP_PIXEL_SCRIPT_URL,
  snapPageView,
} from "./snapPixel";
import {
  configureTiktokPixel,
  resetTiktokPixelForTests,
  TIKTOK_PIXEL_SCRIPT_URL,
  tiktokPageView,
} from "./tiktokPixel";

const META = "544920484695641";
const TIKTOK = "CM2ABC3C77U9K1234567";
const SNAP = "1a2b3c4d-1234-5678-9abc-1a2b3c4d5e6f";

const tiktokScripts = () => document.querySelectorAll(`script[src^="${TIKTOK_PIXEL_SCRIPT_URL}"]`);
const snapScripts = () => document.querySelectorAll(`script[src="${SNAP_PIXEL_SCRIPT_URL}"]`);
/** The calls waiting for each company's script, which never loads in a test. */
// Copied, because the queue also carries TikTok's method names as properties.
const tiktokCalls = () => [...((window.ttq?._i?.[TIKTOK] ?? []) as unknown as unknown[][])];
const snapCalls = () => window.snaptr?.queue ?? [];
const snapEvents = () => snapCalls().filter((call) => call[0] === "track");

beforeEach(() => {
  localStorage.clear();
  resetConsentCacheForTests();
  resetMetaPixelForTests();
  resetTiktokPixelForTests();
  resetSnapPixelForTests();
  document.querySelectorAll("script[src]").forEach((script) => script.remove());
  window.history.replaceState(null, "", "/products/amaali");
});

describe("TikTok and Snap pixels: when they may run", () => {
  it("load nothing and send nothing without marketing consent", () => {
    configureTiktokPixel(TIKTOK);
    configureSnapPixel(SNAP);
    expect(adPageView()).toBe(false);
    setConsent({ analytics: true, marketing: false });
    configureTiktokPixel(TIKTOK);
    configureSnapPixel(SNAP);
    expect(adViewContent({ sku: "SKU-1" }, "AED")).toBe(false);
    expect(tiktokScripts()).toHaveLength(0);
    expect(snapScripts()).toHaveLength(0);
    expect(window.ttq).toBeUndefined();
    expect(window.snaptr).toBeUndefined();
  });

  it("send nothing from a page whose address is private", () => {
    setConsent({ marketing: true });
    window.history.replaceState(null, "", "/reset-password?token=abc");
    configureTiktokPixel(TIKTOK);
    configureSnapPixel(SNAP);
    expect(tiktokPageView()).toBe(false);
    expect(snapPageView()).toBe(false);
    expect(tiktokScripts()).toHaveLength(0);
    expect(snapScripts()).toHaveLength(0);
  });

  it("start once, and only the pixel the market has", () => {
    setConsent({ marketing: true });
    configureTiktokPixel(TIKTOK);
    configureTiktokPixel(TIKTOK);
    configureSnapPixel(null);
    expect(tiktokScripts()).toHaveLength(1);
    expect(tiktokScripts()[0].getAttribute("src")).toBe(`${TIKTOK_PIXEL_SCRIPT_URL}?sdkid=${TIKTOK}&lib=ttq`);
    expect(window.TiktokAnalyticsObject).toBe("ttq");
    expect(snapPageView()).toBe(false);
    expect(snapScripts()).toHaveLength(0);
  });

  it("keep events while the market's ids are still being read, then send them", () => {
    setConsent({ marketing: true });
    expect(adPageView()).toBe(true);
    expect(window.ttq).toBeUndefined();
    configureTiktokPixel(TIKTOK);
    configureSnapPixel(SNAP);
    expect(tiktokCalls()).toEqual([["page"]]);
    expect(snapCalls()).toEqual([
      ["init", SNAP],
      ["track", "PAGE_VIEW", {}],
    ]);
  });

  it("make either pixel a marketing category the banner asks about", () => {
    const off = {
      analytics: null,
      insiderTag: null,
      metaPixel: null,
      tiktokPixel: null,
      snapchatPixel: null,
      onsiteMessages: false,
      firstPartyTracking: false,
    };
    expect(consentCategoriesInUse(off).marketing).toBe(false);
    expect(consentCategoriesInUse({ ...off, tiktokPixel: { pixelId: TIKTOK } }).marketing).toBe(true);
    expect(consentCategoriesInUse({ ...off, snapchatPixel: { pixelId: SNAP } }).marketing).toBe(true);
  });
});

describe("TikTok and Snap pixels: what is sent", () => {
  beforeEach(() => {
    setConsent({ marketing: true });
    configureTiktokPixel(TIKTOK);
    configureSnapPixel(SNAP);
  });

  it("name a product by its SKU under each company's own event names", () => {
    adViewContent({ sku: "SKU-1", unitPrice: 120 }, "AED");
    expect(tiktokCalls()).toEqual([
      [
        "track",
        "ViewContent",
        {
          content_type: "product",
          content_ids: ["SKU-1"],
          contents: [{ content_id: "SKU-1", quantity: 1 }],
          value: 120,
          currency: "AED",
        },
      ],
    ]);
    expect(snapEvents()).toEqual([
      ["track", "VIEW_CONTENT", { item_ids: ["SKU-1"], price: 120, currency: "AED" }],
    ]);
  });

  it("give the value of everything added or checked out", () => {
    adAddToCart([{ sku: "SKU-1", quantity: 2, unitPrice: 10 }], "AED");
    adInitiateCheckout([{ sku: "SKU-1", quantity: 2 }], 20, "AED");
    expect(tiktokCalls().map((call) => [call[1], (call[2] as { value: number }).value])).toEqual([
      ["AddToCart", 20],
      ["InitiateCheckout", 20],
    ]);
    expect(snapEvents().map((call) => [call[1], call[2]])).toEqual([
      ["ADD_CART", { item_ids: ["SKU-1"], number_items: 2, price: 20, currency: "AED" }],
      ["START_CHECKOUT", { item_ids: ["SKU-1"], number_items: 2, price: 20, currency: "AED" }],
    ]);
  });

  it("carry the order id so the same sale is counted once", () => {
    adPurchase("order-1", [{ sku: "SKU-1", quantity: 1 }], 99.5, "AED");
    expect(tiktokCalls()).toHaveLength(1);
    expect(tiktokCalls()[0][3]).toEqual({ event_id: "order-1" });
    expect(snapEvents()[0][2]).toEqual({
      item_ids: ["SKU-1"],
      number_items: 1,
      price: 99.5,
      currency: "AED",
      transaction_id: "order-1",
      client_dedup_id: "order-1",
    });
  });

  it("keep search words that look like an email or a phone number to themselves", () => {
    expect(adSearch("someone@example.com")).toBe(false);
    expect(adSearch("+971 50 123 4567")).toBe(false);
    expect(adSearch("oud")).toBe(true);
    expect(tiktokCalls()).toEqual([["track", "Search", { search_string: "oud" }]]);
    expect(snapEvents()).toEqual([["track", "SEARCH", { search_string: "oud" }]]);
  });

  it("hear that a form was sent, by its key alone", () => {
    expect(adFormSent("corporate-gifts")).toBe(true);
    expect(tiktokCalls()).toEqual([["track", "SubmitForm", { description: "corporate-gifts" }]]);
    expect(snapEvents()).toHaveLength(1);
    expect(snapEvents()[0].slice(0, 2)).toEqual(["track", "CUSTOM_EVENT_1"]);
    expect(JSON.stringify(snapEvents())).toContain("corporate-gifts");
  });

  it("run beside the Meta Pixel, each getting the event once", () => {
    configureMetaPixel(META);
    adViewContent({ sku: "SKU-1" }, "AED");
    expect(window.fbq?.queue.filter((call) => call[0] === "trackSingle")).toHaveLength(1);
    expect(tiktokCalls()).toHaveLength(1);
    expect(snapEvents()).toHaveLength(1);
  });
});
