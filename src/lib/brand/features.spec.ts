import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

// The route files only need view names; the gate runs before any view renders.
vi.mock("@brand-ui", () => {
  const view = () => null;
  return {
    AccountEmployeeBenefitsPageView: view,
    AccountPlaceholderPageView: view,
    AccountRewardsPageView: view,
    AccountSubscriptionDetailPageView: view,
    AccountSubscriptionsPageView: view,
    CatalogJsonLd: view,
    FeaturePlaceholder: view,
    SitePageView: view,
    SubscriptionCheckoutPageView: view,
    SubscriptionsPageView: view,
  };
});

import { sapil } from "./brands/sapil";
import { swissArabian } from "./brands/swiss-arabian";
import {
  FEATURE_ROUTES,
  brandFeatureEnabled,
  brandFeatures,
  brandLinkEnabled,
  featureForPath,
  switchedOffRedirect,
  type BrandFeature,
} from "./features";
import { requireBrandFeature } from "./featureGate";
import { withoutDisabledSections } from "@/features/navigation/utils/brandSections";
import type { NavItem } from "@/features/navigation/types/navigation";

const ALL: BrandFeature[] = ["storeLocator", "blog", "loyalty", "subscriptions", "giftBox", "employeeBenefits", "reviews", "accountPayments"];
/** Swiss Arabian's sections that are off: the gift box (not built, UAE-G907) and Payments (saved cards not built, owner 2027-01-01). */
const SWISS_OFF: BrandFeature[] = ["giftBox", "accountPayments"];
const ORIGINAL_CODE = process.env.NEXT_PUBLIC_STOREFRONT_BRAND_CODE;

afterEach(() => {
  if (ORIGINAL_CODE === undefined) delete process.env.NEXT_PUBLIC_STOREFRONT_BRAND_CODE;
  else process.env.NEXT_PUBLIC_STOREFRONT_BRAND_CODE = ORIGINAL_CODE;
});

describe("brand features", () => {
  it("Swiss Arabian keeps every built section on (the gift box and saved cards are not built yet)", () => {
    for (const feature of ALL) expect(swissArabian.features[feature]).toBe(!SWISS_OFF.includes(feature));
  });

  it("Sapil launches with the Journal only", () => {
    expect(sapil.features).toEqual({
      storeLocator: false,
      blog: true,
      loyalty: false,
      subscriptions: false,
      giftBox: false,
      employeeBenefits: false,
      reviews: false,
      accountPayments: true,
    });
  });

  it("every feature owns at least one route", () => {
    for (const feature of ALL) expect(FEATURE_ROUTES[feature].length).toBeGreaterThan(0);
  });

  it("maps paths (any language prefix, query or sub-path) to their feature", () => {
    expect(featureForPath("/store-locator")).toBe("storeLocator");
    expect(featureForPath("/ar/store-locator?x=1")).toBe("storeLocator");
    expect(featureForPath("/blog/a-post")).toBe("blog");
    expect(featureForPath("/account/rewards")).toBe("loyalty");
    expect(featureForPath("/account/membership")).toBe("loyalty");
    expect(featureForPath("/subscriptions/PLAN/checkout")).toBe("subscriptions");
    expect(featureForPath("/account/subscription/abc")).toBe("subscriptions");
    expect(featureForPath("/gift-box")).toBe("giftBox");
    expect(featureForPath("/account/employee-benefits")).toBe("employeeBenefits");
    // Neighbours and externals are not owned.
    expect(featureForPath("/storesxyz")).toBeNull();
    expect(featureForPath("/store-locatorxyz")).toBeNull();
    // The old dev-only address is no longer the store locator.
    expect(featureForPath("/stores")).toBeNull();
    expect(featureForPath("/account/orders")).toBeNull();
    expect(featureForPath("/products/blog-perfume")).toBeNull();
    expect(featureForPath("https://example.com/stores")).toBeNull();
    expect(featureForPath("//cdn.example.com/blog")).toBeNull();
  });

  it("brandLinkEnabled hides only switched-off sections", () => {
    expect(brandLinkEnabled("/store-locator", sapil.features)).toBe(false);
    expect(brandLinkEnabled("/account/rewards", sapil.features)).toBe(false);
    expect(brandLinkEnabled("/blog", sapil.features)).toBe(true);
    expect(brandLinkEnabled("/products", sapil.features)).toBe(true);
    for (const [feature, routes] of Object.entries(FEATURE_ROUTES)) {
      // The gift box is not built yet: a menu link to it is dropped (UAE-G907).
      for (const route of routes) expect(brandLinkEnabled(route, swissArabian.features)).toBe(!SWISS_OFF.includes(feature as BrandFeature));
    }
  });

  it("sends a switched-off Payments address to the dashboard, keeping the language", () => {
    expect(switchedOffRedirect("/account/payments", swissArabian.features)).toBe("/account");
    expect(switchedOffRedirect("/ar/account/payments?x=1", swissArabian.features)).toBe("/ar/account");
    expect(switchedOffRedirect("/account/payments", sapil.features)).toBeNull();
    // A section without a redirect still answers not found.
    expect(switchedOffRedirect("/gift-box", swissArabian.features)).toBeNull();
    expect(featureForPath("/account/payments")).toBe("accountPayments");
  });

  it("follows the deployment's brand code", () => {
    process.env.NEXT_PUBLIC_STOREFRONT_BRAND_CODE = "SAPIL";
    expect(brandFeatures()).toEqual(sapil.features);
    expect(brandFeatureEnabled("subscriptions")).toBe(false);
    process.env.NEXT_PUBLIC_STOREFRONT_BRAND_CODE = "SWISS_ARABIAN";
    expect(brandFeatureEnabled("subscriptions")).toBe(true);
    delete process.env.NEXT_PUBLIC_STOREFRONT_BRAND_CODE;
    expect(brandFeatures()).toEqual(swissArabian.features);
  });

  it("requireBrandFeature answers not found for a switched-off section", () => {
    expect(() => requireBrandFeature("storeLocator", sapil.features)).toThrow("NEXT_NOT_FOUND");
    expect(() => requireBrandFeature("blog", sapil.features)).not.toThrow();
    for (const feature of ALL.filter((name) => !SWISS_OFF.includes(name))) {
      expect(() => requireBrandFeature(feature, swissArabian.features)).not.toThrow();
    }
    expect(() => requireBrandFeature("giftBox", swissArabian.features)).toThrow("NEXT_NOT_FOUND");
  });

  it("drops menu links into switched-off sections (and groups left empty)", () => {
    const item = (id: string, href: string | null, children?: NavItem[]): NavItem => ({
      id,
      label: id,
      slug: null,
      type: "URL",
      href,
      children,
    });
    const menu = [
      item("shop", "/products"),
      item("stores", "/store-locator"),
      item("help", null, [item("faq", "/faq"), item("rewards", "/account/rewards")]),
      item("club", null, [item("plans", "/subscriptions")]),
    ];
    expect(withoutDisabledSections(menu, sapil.features).map((i) => [i.id, i.children?.map((c) => c.id)])).toEqual([
      ["shop", undefined],
      ["help", ["faq"]],
    ]);
    expect(withoutDisabledSections(menu, swissArabian.features)).toEqual(menu);
  });
});

describe("gated routes", () => {
  const ROUTES: Array<[string, () => Promise<{ default: (props: never) => unknown }>]> = [
    ["/account/rewards", () => import("@/app/[site]/[locale]/(account)/account/rewards/page")],
    ["/account/membership", () => import("@/app/[site]/[locale]/(account)/account/membership/page")],
    ["/account/employee-benefits", () => import("@/app/[site]/[locale]/(account)/account/employee-benefits/page")],
    ["/account/subscription", () => import("@/app/[site]/[locale]/(account)/account/subscription/page")],
    ["/account/subscription/[id]", () => import("@/app/[site]/[locale]/(account)/account/subscription/[id]/page")],
    ["/subscriptions", () => import("@/app/[site]/[locale]/(shop)/subscriptions/page")],
    ["/subscriptions/[planCode]", () => import("@/app/[site]/[locale]/(shop)/subscriptions/[planCode]/page")],
    [
      "/subscriptions/[planCode]/checkout",
      () => import("@/app/[site]/[locale]/(checkout)/subscriptions/[planCode]/checkout/page"),
    ],
    ["/store-locator", () => import("@/app/[site]/[locale]/(shop)/store-locator/page")],
  ];

  it.each(ROUTES)("%s answers not found on Sapil", async (_path, load) => {
    process.env.NEXT_PUBLIC_STOREFRONT_BRAND_CODE = "SAPIL";
    const page = (await load()).default;
    const props = { params: Promise.resolve({ id: "x", planCode: "x" }) } as never;
    await expect(Promise.resolve().then(() => page(props))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("Swiss Arabian still renders the rewards page", async () => {
    process.env.NEXT_PUBLIC_STOREFRONT_BRAND_CODE = "SWISS_ARABIAN";
    const page = (await import("@/app/[site]/[locale]/(account)/account/rewards/page")).default;
    expect(() => page()).not.toThrow();
  });
});
