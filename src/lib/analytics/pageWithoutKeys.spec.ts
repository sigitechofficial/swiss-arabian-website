import { describe, expect, it } from "vitest";
import { pagePathWithoutKeys } from "./pageWithoutKeys";

// Every key here is made up. The backend's rule is tested with the same list (page-path-without-keys.spec.ts).
const UUID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const PRIVATE: Array<[string, string]> = [
  // Our website's own private routes (src/app/…/[param]).
  [`/review/${UUID}`, "/review/[token]"],
  ["/review/eyJhbGciOi.J9.abc-DEF_1", "/review/[token]"],
  ["/order-confirmation/SA-100234", "/order-confirmation/[orderId]"],
  ["/track/SA-100234", "/track/[orderNumber]"],
  ["/track/SA-100234/return", "/track/[orderNumber]/return"],
  ["/account/orders/cmabc123", "/account/orders/[id]"],
  ["/account/orders/cmabc123/return", "/account/orders/[id]/return"],
  ["/account/subscription/cmabc123", "/account/subscription/[id]"],
  // Shopify's.
  ["/checkouts/cn/hWNJabc123XYZ", "/checkouts"],
  ["/checkouts/cn/hWNJabc123XYZ/thank-you", "/checkouts/thank-you"],
  ["/checkouts/ar/thank_you", "/checkouts/thank_you"],
  ["/checkouts/sim/0a1b2c", "/checkouts"],
  ["/checkouts/ac/hWNJabc123XYZ/recover?key=1", "/checkouts/recover"],
  ["/orders/0a1b2c3d", "/orders"],
  ["/orders/0a1b2c3d/authenticate", "/orders"],
  ["/account/reset/77/abcdef", "/account/reset"],
  ["/account/activate/77/abcdef", "/account/activate"],
  ["/account/login/multipass/tok", "/account/login/multipass"],
  ["/account/9f8e7d6c", "/account"],
  ["/cart/c/Z2NwLWV1?key=1", "/cart"],
  ["/gift_cards/6123/abcdef", "/gift_cards"],
  // An app's page keeps its words, whatever stands before it.
  ["/apps/search-result", "/apps/search-result"],
  ["/apps/search-result/", "/apps/search-result/"],
  ["/apps/track/8f3e2a", "/apps/track"],
  ["/apps/8f3e2a", "/apps"],
  ["/tools/returns/8f3e2a", "/tools/returns"],
  // A key on a page we do not know.
  [`/unknown/${UUID}/x`, "/unknown/[key]"],
  ["/unknown/shopper@example.com", "/unknown/[key]"],
  ["/pages/shopper@example.com", "/pages/[key]"],
];

describe("a page address without the key to one shopper’s order or account", () => {
  it.each(PRIVATE)("%s is %s", (address, cut) => {
    expect(pagePathWithoutKeys(address)).toBe(cut);
    expect(pagePathWithoutKeys(cut)).toBe(cut);
  });

  it.each(PRIVATE)("%s: a language, a market or a store number before it changes nothing", (address, cut) => {
    for (const before of ["/ar", "/ar-ae", "/~KSA", "/~KSA/ar", "/61234567"]) {
      expect(pagePathWithoutKeys(before + address)).toBe(before + cut);
      expect(pagePathWithoutKeys(before + cut)).toBe(before + cut);
    }
  });

  it.each([
    ["/checkouts/cn/hWNJabc123XYZ/ar-ae/stock-problems", "/ar/checkouts/stock-problems"],
    ["/checkouts/cn/hWNJabc123XYZ/ar", "/ar/checkouts"],
    ["/checkouts/cn/hWNJabc123XYZ/en-ae", "/checkouts"],
    ["/ar/checkouts/cn/hWNJabc123XYZ/ar-ae", "/ar/checkouts"],
  ])("a checkout names its language after the key: %s is %s", (address, cut) => {
    expect(pagePathWithoutKeys(address)).toBe(cut);
    expect(pagePathWithoutKeys(cut)).toBe(cut);
  });

  it.each([
    "/",
    "/ar",
    "/cart",
    "/cart/40123456789012:1,40123456789013:2",
    "/cart/update.js",
    "/cart/add",
    "/customer_authentication/redirect",
    "/checkouts",
    "/ar/collections/sale/products/oud",
    "/products/0f8fad5bd9cb469fa165708677289501",
    "/pages/order-status",
    "/pages/track",
    "/blogs/news/orders-over-100",
    "/account/login",
    "/account/orders",
    "/track",
    "/subscriptions/monthly-3/checkout",
    "/offers/SUMMER10",
    "/early-access/ramadan",
    "/policies/shipping-policy",
    "/index.json",
    "/account/unsubscribe",
    "/wpm@1a2b/custom/web-pixel@0411/sandbox/modern/products/oud",
  ])("%s has no key and stays", (address) => {
    expect(pagePathWithoutKeys(address)).toBe(address);
  });

  it("a query or a fragment never stays", () => {
    expect(pagePathWithoutKeys("/collections/sale?token=1#top")).toBe("/collections/sale");
  });

  it("is decoded once, so one page is one line", () => {
    const arabic = "/collections/\u0639\u0637\u0648\u0631";
    expect(pagePathWithoutKeys(encodeURI(arabic))).toBe(arabic);
    expect(pagePathWithoutKeys(arabic)).toBe(arabic);
    expect(pagePathWithoutKeys("/%2Fproducts%2Foud%3Futm_source=x")).toBe("/products/oud");
    // The key behind an encoded slash is found.
    expect(pagePathWithoutKeys("/orders%2F0a1b2c3d")).toBe("/orders");
  });

  it.each(["/products/100%", "/products/%d8%zz", "/products/50%2525-off"])(
    "a broken or doubled encoding stays as it came: %s",
    (address) => {
      expect(pagePathWithoutKeys(address)).toBe(address);
      expect(pagePathWithoutKeys(pagePathWithoutKeys(address))).toBe(address);
    },
  );
});
