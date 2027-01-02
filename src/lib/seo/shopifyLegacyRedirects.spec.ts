import { describe, expect, it } from "vitest";
import { shopifyLegacyPolicy, shopifyLegacyRedirect } from "./shopifyLegacyRedirects";

describe("shopifyLegacyRedirect", () => {
  it.each([
    [
      "/collections/fusion-oud/products/shaghaf-oud-75ml",
      "/products/shaghaf-oud-75ml",
    ],
    ["/collections/all/products/rose-01/", "/products/rose-01"],
    ["/collections/all", "/products"],
    ["/ar/collections/all/", "/ar/products"],
    ["/pages/wishlist", "/account/wishlist"],
    ["/pages/rapid-search-results", "/search"],
    ["/pages/order-status", "/track"],
    ["/ar/pages/blogs", "/ar/blog"],
    ["/pages/product-feed", "/pages/download-product-catalogue"],
    ["/pages/collection-bundle", "/collections/bundles"],
    ["/account/login", "/login"],
    ["/account/register", "/register"],
    ["/account/reset/123/abc", "/forgot-password"],
    ["/account/orders/9f8e7d", "/account/orders"],
    ["/pages/about-us", "/our-story"],
    ["/pages/our-story-1", "/our-story"],
    ["/pages/FAQ", "/faq"],
    ["/blogs/news/how-to-layer-oud", "/blog/how-to-layer-oud"],
    ["/blogs/news", "/blog"],
    ["/blogs", "/blog"],
    ["/blogs/", "/blog"],
    ["/blogs/blog/tagged/oud", "/blog/tag/oud"],
    [
      "/ar/collections/fusion-oud/products/shaghaf-oud-75ml",
      "/ar/products/shaghaf-oud-75ml",
    ],
    ["/ar/account/login", "/ar/login"],
    ["/uae/track-order/", "/track"],
    ["/ksa/pages/faq", "/faq"],
    ["/uae/products/rose-01", "/products/rose-01"],
  ])("%s → %s", (from, to) => {
    expect(shopifyLegacyRedirect(from)).toBe(to);
  });

  it.each([
    "/products/shaghaf-oud-75ml",
    "/collections/fusion-oud",
    "/account/orders",
    "/account/orders/de5d6160-ef0d-4382-ad56-d31e81004aea",
    "/pages/some-campaign",
    // Policy addresses: the market's own page decides (shopifyLegacyPolicy), never a fixed handle.
    "/policies/privacy-policy",
    "/policies/contact-information",
    "/return-policy",
    "/",
    "/ar",
  ])("leaves %s alone", (path) => {
    expect(shopifyLegacyRedirect(path)).toBeNull();
  });
});

describe("shopifyLegacyRedirect per brand", () => {
  it("applies Swiss Arabian's own page renames only to Swiss Arabian", () => {
    expect(shopifyLegacyPolicy("/policies/privacy-policy", "SWISS_ARABIAN")).toBe("PRIVACY");
    expect(shopifyLegacyPolicy("/policies/privacy-policy", "SAPIL")).toBeNull();
    expect(shopifyLegacyRedirect("/uae/products", "SAPIL")).toBeNull();
  });

  it("keeps Shopify's standard URL shapes for every brand", () => {
    expect(shopifyLegacyRedirect("/collections/all", "SAPIL")).toBe("/products");
    expect(shopifyLegacyRedirect("/blogs/news/oud-guide", "SAPIL")).toBe("/blog/oud-guide");
    expect(shopifyLegacyRedirect("/ar/account/login", "SAPIL")).toBe("/ar/login");
  });
});

describe("shopifyLegacyPolicy (UAE-G457)", () => {
  it.each([
    ["/policies/shipping-policy", "SHIPPING"],
    ["/policies/refund-policy", "REFUND"],
    ["/ar/policies/privacy-policy", "PRIVACY"],
    ["/policies/terms-of-service", "TERMS"],
    ["/policies/contact-information", "CONTACT"],
    ["/refund-policy", "REFUND"],
    ["/return-policy", "REFUND"],
    ["/privacy-policy", "PRIVACY"],
    ["/uae/return-policy/", "REFUND"],
    ["/ar/uae/return-policy", "REFUND"],
  ])("%s is the market's %s page", (path, kind) => {
    expect(shopifyLegacyPolicy(path, "SWISS_ARABIAN")).toBe(kind);
    // Never also a fixed redirect.
    expect(shopifyLegacyRedirect(path, "SWISS_ARABIAN")).toBeNull();
  });

  it.each(["/pages/privacy-policy", "/policies/unknown", "/products/rose-01", "/track-order"])(
    "%s is not a policy address",
    (path) => {
      expect(shopifyLegacyPolicy(path, "SWISS_ARABIAN")).toBeNull();
    },
  );
});

/** SEO audit p22–23: the store locator lives at /store-locator (and /store-locator/<emirate>). */
describe("store-locator addresses", () => {
  it.each(["/store-locator", "/store-locator/dubai", "/store-locator/dubai/dubai-mall", "/ar/store-locator/sharjah"])(
    "%s is the store locator itself, not a redirect",
    (path) => {
      expect(shopifyLegacyRedirect(path, "SWISS_ARABIAN")).toBeNull();
    },
  );

  it.each([
    // The live Shopify store's address (indexed by Google) moves to the new one.
    ["/pages/store-locator", "/store-locator"],
    ["/ar/pages/store-locator", "/ar/store-locator"],
    ["/pages/stores", "/store-locator"],
    ["/pages/our-stores", "/store-locator"],
  ])("sends the Shopify page %s to %s", (path, target) => {
    expect(shopifyLegacyRedirect(path, "SWISS_ARABIAN")).toBe(target);
  });
});

describe("addresses only Shopify has (UAE-G1652)", () => {
  it.each([
    ["/collections/oud/gift-sets", "/collections/oud"],
    ["/ar/collections/oud/men", "/ar/collections/oud"],
    ["/collections/vendors", "/products"],
    ["/collections/types", "/products"],
    ["/checkouts/cn/abc/information", "/cart"],
    ["/43694547/checkouts/abc", "/cart"],
    ["/cart/c/abc", "/cart"],
    ["/43694547/orders/abc/authenticate", "/track"],
    ["/gift_cards/43694547/abc", "/contact"],
  ])("%s opens %s, for every brand", (path, target) => {
    for (const brand of ["SWISS_ARABIAN", "SAPIL"]) expect(shopifyLegacyRedirect(path, brand)).toBe(target);
  });

  it.each(["/collections/oud", "/collections/oud/p/2", "/cart", "/checkout", "/checkout/success", "/products", "/track"])(
    "%s is a page of our own",
    (path) => expect(shopifyLegacyRedirect(path, "SWISS_ARABIAN")).toBeNull(),
  );
});
