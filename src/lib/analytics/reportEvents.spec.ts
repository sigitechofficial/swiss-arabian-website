import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/config/env", () => ({
  env: { apiBaseUrl: "http://api.test", tracking: { engagementSeconds: 10 } },
}));
vi.mock("@/lib/auth/token", () => ({ getAccessToken: () => null }));
vi.mock("@/lib/api/storefrontHost", () => ({ resolveStorefrontHost: async () => "sa.test" }));
vi.mock("@/lib/storefront/context", () => ({ storefrontContextQuery: () => "" }));

import { resetConsentCacheForTests } from "@/lib/consent/consent";
import {
  markPageNotFound,
  pageTypeForPath,
  resetOrderOfferEventsForTests,
  resetRecommendationEventsForTests,
  resetWebVitalsForTests,
  trackOrderAddOnOfferViewed,
  trackRecommendationClicked,
  trackRecommendationImpression,
  trackSearchResultClicked,
  trackSearchResultsViewed,
  trackWebVital,
  trackPromoAnswerTimeout,
  webVitalTargetSelector,
} from "./siteEvents";
import {
  queuedEventsForTests,
  resetTrackerForTests,
  setFirstPartyTracking,
  setTrackingConsent,
} from "./tracker";
import { productSlugFromHref, recommendationIndexForClick } from "./useRecommendationTracking";
import { stripLocalePrefix } from "@/lib/i18n/localePath";

beforeEach(() => {
  resetTrackerForTests();
  resetRecommendationEventsForTests();
  resetOrderOfferEventsForTests();
  resetWebVitalsForTests();
  localStorage.clear();
  sessionStorage.clear();
  resetConsentCacheForTests();
  setFirstPartyTracking(true);
  setTrackingConsent("granted");
});

describe("pageTypeForPath (Shopify web performance page types)", () => {
  it("names the store's page types", () => {
    expect(pageTypeForPath("/")).toBe("Index");
    expect(pageTypeForPath("/products/rose-01")).toBe("Product");
    expect(pageTypeForPath("/products")).toBe("Collection");
    expect(pageTypeForPath("/products/p/2")).toBe("Collection");
    expect(pageTypeForPath("/collections/oud")).toBe("Collection");
    expect(pageTypeForPath("/collections")).toBe("List collections");
    expect(pageTypeForPath("/cart")).toBe("Cart");
    expect(pageTypeForPath("/search")).toBe("Search");
    expect(pageTypeForPath("/blog")).toBe("Blog");
    expect(pageTypeForPath("/blog/how-to-layer")).toBe("Article");
    expect(pageTypeForPath("/pages/about")).toBe("Page");
    expect(pageTypeForPath("/checkout")).toBe("Checkout");
    expect(pageTypeForPath("/account/orders")).toBe("Account");
    expect(pageTypeForPath("/login")).toBe("Account");
  });

  // Every storefront route (src/app/[site]/[locale]) has a page type; checked 2026-12-20.
  const ROUTES: Array<[string, string]> = [
    ["/", "Index"],
    ["/products", "Collection"],
    ["/products/p/3", "Collection"],
    ["/products/oud-mood", "Product"],
    ["/collections", "List collections"],
    ["/collections/oud", "Collection"],
    ["/collections/oud/p/2", "Collection"],
    ["/categories/perfumes", "Collection"],
    ["/categories/perfumes/p/2", "Collection"],
    ["/offers/RAMADAN", "Collection"],
    ["/cart", "Cart"],
    ["/search", "Search"],
    ["/blog", "Blog"],
    ["/blog/p/2", "Blog"],
    ["/blog/author/sara", "Blog"],
    ["/blog/author/sara/p/2", "Blog"],
    ["/blog/tag/oud", "Blog"],
    ["/blog/topic/layering", "Blog"],
    ["/blog/how-to-layer", "Article"],
    ["/blog/how-to-layer/preview", "Article"],
    ["/pages/about", "Page"],
    ["/policies/refund-policy", "Page"],
    ["/contact", "Page"],
    ["/faq", "Page"],
    ["/our-story", "Page"],
    ["/return-terms", "Page"],
    ["/store-locator", "Page"],
    ["/store-locator/dubai/mall", "Page"],
    ["/lp/eid", "Page"],
    ["/subscriptions", "List collections"],
    ["/subscriptions/monthly", "Product"],
    ["/subscriptions/monthly/checkout", "Checkout"],
    ["/checkout", "Checkout"],
    ["/checkout/payment/success", "Checkout"],
    ["/payments/tabby/return", "Checkout"],
    ["/order-confirmation/o1", "Checkout"],
    ["/account", "Account"],
    ["/account/orders/1", "Account"],
    ["/login", "Account"],
    ["/register", "Account"],
    ["/forgot-password", "Account"],
    ["/reset-password", "Account"],
    ["/verify", "Account"],
    ["/track/SA1001", "Other"],
    ["/review/t1", "Other"],
    ["/newsletter/confirm", "Other"],
    ["/r", "Other"],
  ];

  it.each(ROUTES)("%s is %s, in every language prefix and on a shared-address market", (path, type) => {
    expect(pageTypeForPath(path)).toBe(type);
    // The tracker strips the language (and market) prefix first: en, ar and a config language (fr).
    for (const prefix of ["", "/ar", "/fr", "/en", "/~KWT/ar"]) {
      const full = path === "/" ? prefix || "/" : `${prefix}${path}`;
      expect(pageTypeForPath(stripLocalePrefix(full))).toBe(type);
    }
  });
});

describe("trackPromoAnswerTimeout (UAE-G1279)", () => {
  it("sends the catalog's api_latency_threshold_breached with the endpoint, limit and outcome", () => {
    trackPromoAnswerTimeout(5, 8000);
    const [event] = queuedEventsForTests().filter((e) => e.eventName === "api_latency_threshold_breached");
    expect(event.properties).toMatchObject({
      endpoint: "storefront.promotions.discovery",
      thresholdMs: 8000,
      outcome: "list_price_shown",
      waitingProducts: 5,
    });
  });
});

describe("trackWebVital", () => {
  it("records LCP, INP, CLS, FCP and TTFB with the page type of the page that was loaded", () => {
    trackWebVital({ id: "v1", name: "LCP", value: 2533.6, rating: "needs-improvement" }, "/products/rose-01");
    trackWebVital({ id: "v2", name: "CLS", value: 0.123456 }, "/");
    trackWebVital({ id: "v3", name: "TTFB", value: 120.4 }, "/");
    trackWebVital({ id: "v4", name: "FCP", value: 980.6 }, "/");
    trackWebVital({ id: "v5", name: "FID", value: 12 }, "/");
    const events = queuedEventsForTests();
    expect(events.map((e) => e.properties.metric)).toEqual(["LCP", "CLS", "TTFB", "FCP"]);
    expect(events[2].properties).toMatchObject({ metric: "TTFB", value: 120, pageType: "Index" });
    expect(events[3].properties).toMatchObject({ metric: "FCP", value: 981, pageType: "Index" });
    expect(events[0].properties).toMatchObject({
      metric: "LCP",
      value: 2534,
      rating: "needs-improvement",
      pageType: "Product",
      pagePath: "/products/rose-01",
    });
    expect(events[1].properties).toMatchObject({ metric: "CLS", value: 0.1235, pageType: "Index" });
  });

  it("sends the element behind a vital as a short selector, never text (UAE-G1244)", () => {
    trackWebVital({ id: "t1", name: "INP", value: 168, target: "main>button.add-to-bag" }, "/products/rose-01");
    trackWebVital({ id: "t2", name: "LCP", value: 2000, target: `div.${"a".repeat(150)}` }, "/products/rose-01");
    trackWebVital({ id: "t3", name: "CLS", value: 0.2, target: "Add to bag" }, "/products/rose-01");
    trackWebVital({ id: "t4", name: "FCP", value: 900, target: undefined }, "/products/rose-01");
    const [inp, lcp, cls, fcp] = queuedEventsForTests().map((e) => e.properties);
    expect(inp.target).toBe("main>button.add-to-bag");
    expect(String(lcp.target)).toHaveLength(100);
    expect(cls.target).toBeUndefined();
    expect(fcp.target).toBeUndefined();
    expect(webVitalTargetSelector("span#sara@example.com")).toBeUndefined();
    expect(webVitalTargetSelector("div#order-971500000001")).toBeUndefined();
  });

  it("records each metric of a page load once (Next can report it again)", () => {
    trackWebVital({ id: "v9", name: "INP", value: 120 }, "/cart");
    trackWebVital({ id: "v9", name: "INP", value: 120 }, "/cart");
    trackWebVital({ id: "v10", name: "INP", value: 120 }, "/cart");
    expect(queuedEventsForTests()).toHaveLength(1);
  });

  it("a page shown as not found is Shopify's 404, whatever its address looks like", () => {
    markPageNotFound("/collections/gone");
    trackWebVital({ id: "v1", name: "LCP", value: 900 }, "/collections/gone");
    trackWebVital({ id: "v2", name: "CLS", value: 0 }, "/collections/oud");
    const events = queuedEventsForTests();
    expect(events[0].properties).toMatchObject({ pageType: "404", pagePath: "/collections/gone" });
    expect(events[1].properties).toMatchObject({ pageType: "Collection" });
  });

  it("a back/forward-cache restore is a page load of its own: measured again, once", () => {
    trackWebVital({ id: "v1", name: "LCP", value: 2000, navigationType: "navigate" }, "/");
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    trackWebVital({ id: "v2", name: "LCP", value: 300, navigationType: "back-forward-cache" }, "/products/oud");
    trackWebVital({ id: "v3", name: "LCP", value: 300, navigationType: "back-forward-cache" }, "/products/oud");
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    trackWebVital({ id: "v4", name: "LCP", value: 280, navigationType: "back-forward-cache" }, "/products/oud");
    const events = queuedEventsForTests();
    expect(events.map((e) => [e.properties.value, e.properties.navigationType, e.properties.pagePath])).toEqual([
      [2000, "navigate", "/"],
      [300, "back-forward-cache", "/products/oud"],
      [280, "back-forward-cache", "/products/oud"],
    ]);
  });

  it("all figures of one page load carry one random word, another load another one, and nothing is stored (UAE-G1389)", () => {
    const stored = () => [document.cookie, ...Object.values({ ...localStorage }), ...Object.values({ ...sessionStorage })].join(" ");
    trackWebVital({ id: "v1", name: "LCP", value: 2000, navigationType: "navigate" }, "/");
    trackWebVital({ id: "v2", name: "CLS", value: 0.01, navigationType: "navigate" }, "/");
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    trackWebVital({ id: "v3", name: "LCP", value: 300, navigationType: "back-forward-cache" }, "/");
    const [lcp, cls, restored] = queuedEventsForTests().map((e) => String(e.properties.pageLoad));
    // Letters only: digits could be taken for a phone number, and the backend would refuse the event.
    expect(lcp).toMatch(/^[a-z]{16}$/);
    expect(cls).toBe(lcp);
    expect(restored).toMatch(/^[a-z]{16}$/);
    expect(restored).not.toBe(lcp);
    expect(stored()).not.toContain(lcp);
  });

  it("sends nothing without analytics consent", () => {
    setTrackingConsent("denied");
    trackWebVital({ id: "v1", name: "LCP", value: 2000 }, "/");
    expect(queuedEventsForTests()).toHaveLength(0);
  });
});

describe("recommendation events", () => {
  it("records shown and clicked products with their section and position", () => {
    const product = { id: "p1", variantId: "v1", sku: "SKU1", slug: "rose-01" };
    trackRecommendationImpression("pdp_also_like", product, 2);
    trackRecommendationClicked("pdp_also_like", product, 2);
    const [shown, clicked] = queuedEventsForTests();
    expect(shown.eventName).toBe("product_recommendation_impression");
    expect(clicked.eventName).toBe("product_recommendation_clicked");
    expect(clicked.properties).toMatchObject({
      productId: "p1",
      variantId: "v1",
      sku: "SKU1",
      surface: "pdp_also_like",
      position: 2,
    });
  });

  it("a section that renders again does not show its products again on the same page", () => {
    const product = { id: "p1", slug: "rose-01" };
    trackRecommendationImpression("pdp_also_like", product, 1);
    trackRecommendationImpression("pdp_also_like", product, 3);
    trackRecommendationImpression("cart_drawer", product, 1);
    expect(queuedEventsForTests().map((e) => e.properties.surface)).toEqual(["pdp_also_like", "cart_drawer"]);
  });

  it("finds the clicked product from a marked item or the card's product link", () => {
    const root = document.createElement("section");
    root.innerHTML = `
      <ul>
        <li><a href="/en/products/rose-01">Rose</a><button id="add1">Add</button></li>
        <li><a href="/en/products/oud-02?x=1">Oud</a><button id="add2">Add</button></li>
      </ul>
      <article data-rec-index="2"><button id="add3">Add</button></article>`;
    document.body.appendChild(root);
    const products = [{ slug: "rose-01" }, { slug: "oud-02" }, { slug: "amber-03" }];
    const at = (selector: string) => root.querySelector(selector) as Element;
    expect(recommendationIndexForClick(at("#add1"), root, products)).toBe(0);
    expect(recommendationIndexForClick(at("a[href*='oud']"), root, products)).toBe(1);
    expect(recommendationIndexForClick(at("#add3"), root, products)).toBe(2);
    // A click on the list itself (several products) is not a product click.
    expect(recommendationIndexForClick(at("ul"), root, products)).toBe(-1);
    root.remove();
  });

  it("reads the slug from localized product links", () => {
    expect(productSlugFromHref("/ar/products/%D8%B9%D9%88%D8%AF")).toBe("عود");
    expect(productSlugFromHref("/products/rose-01#reviews")).toBe("rose-01");
    expect(productSlugFromHref("/collections/oud")).toBeNull();
  });
});

describe("search events", () => {
  it("records a search with its words and result count, and clicks on its results with the same id", () => {
    trackSearchResultsViewed("q1", "oud royal", 12);
    trackSearchResultClicked("q1", { id: "p1", variantId: "v1", sku: "SKU1", slug: "oud-royal" }, 3);
    const [search, click] = queuedEventsForTests();
    expect(search.eventName).toBe("search_results_viewed");
    expect(search.properties).toMatchObject({ searchId: "q1", searchTerm: "oud royal", resultCount: 12 });
    expect(click.eventName).toBe("search_result_clicked");
    expect(click.properties).toMatchObject({ searchId: "q1", productId: "p1", variantId: "v1", sku: "SKU1", position: 3 });
  });
});

describe("the offer on the thank-you page (680)", () => {
  it("is sent once per order, also after a reload, with the order and the products the server counts by", () => {
    trackOrderAddOnOfferViewed("order-1", ["p1", "p2"]);
    trackOrderAddOnOfferViewed("order-1", ["p1", "p2"]);
    resetOrderOfferEventsForTests(); // a reload: only what the tab keeps is left
    trackOrderAddOnOfferViewed("order-1", ["p1", "p2"]);
    trackOrderAddOnOfferViewed("order-2", ["p1"]);
    const sent = queuedEventsForTests();
    expect(sent.map((e) => [e.eventName, e.properties])).toEqual([
      ["order_add_on_offer_viewed", expect.objectContaining({ orderId: "order-1", productIds: "p1,p2", resultCount: 2 })],
      ["order_add_on_offer_viewed", expect.objectContaining({ orderId: "order-2", productIds: "p1", resultCount: 1 })],
    ]);
  });

  it("follows the analytics answer: nothing after a no", () => {
    setTrackingConsent("denied");
    trackOrderAddOnOfferViewed("order-1", ["p1", "p2"]);
    expect(queuedEventsForTests()).toEqual([]);
  });
});
