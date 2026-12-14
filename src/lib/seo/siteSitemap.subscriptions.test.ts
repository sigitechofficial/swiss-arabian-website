import { describe, expect, it, vi } from "vitest";

/** The Subscriptions page and live plan pages are listed only while the market sells subscriptions. */
vi.mock("@/lib/seo/requestOrigin", () => ({
  requestOrigin: async () => "https://uae.example.com",
  requestSiteBase: async () => "https://uae.example.com",
}));
vi.mock("@/lib/seo/serverMarket", () => ({
  loadServerMarkets: async () => null,
  pageOwnMarketCode: async () => null,
  resolveCatalogMarketFor: async () => ({ zoneCode: "AE", market: null }),
}));
const state = vi.hoisted(() => ({
  feature: true,
  enabled: true,
  plans: [] as Array<{ planCode: string; publishedAt: string }>,
}));
vi.mock("@/lib/brand/features", () => ({
  brandFeatureEnabled: (name: string) => name === "subscriptions" && state.feature,
  brandLinkEnabled: () => true,
}));
vi.mock("@/features/catalog/api/catalog.service", () => ({
  fetchCatalogSitemap: async () => ({ entries: [], noindexPaths: [] }),
}));
vi.mock("@/features/site-pages/api/sitePages.service", () => ({ fetchSitePages: async () => [] }));
vi.mock("@/features/blog/api/blogApi", () => ({ fetchBlogSlugs: async () => [] }));
vi.mock("@/features/stores/api/storesApi", () => ({ fetchStoreSlugs: async () => ({ stores: [], areas: [] }) }));
vi.mock("@/features/subscriptions/api/subscription.api", () => ({
  getSubscriptionSettings: async () => ({ enabled: state.enabled }),
  listSubscriptionPlans: async () => state.plans,
}));

import { siteSitemap } from "./siteSitemap";

const urls = async () => (await siteSitemap()).map((entry) => entry.url);

describe("siteSitemap subscriptions", () => {
  it("lists the page and each live plan, newest plan date on the page", async () => {
    state.feature = true;
    state.enabled = true;
    state.plans = [
      { planCode: "SILVER", publishedAt: "2026-11-01T00:00:00Z" },
      { planCode: "GOLD", publishedAt: "2026-12-01T00:00:00Z" },
    ];
    const entries = await siteSitemap();
    const page = entries.find((entry) => entry.url === "https://uae.example.com/subscriptions");
    expect(page?.lastModified).toBe("2026-12-01T00:00:00Z");
    expect(entries.map((entry) => entry.url)).toEqual(
      expect.arrayContaining([
        "https://uae.example.com/subscriptions/SILVER",
        "https://uae.example.com/subscriptions/GOLD",
      ]),
    );
  });

  it("lists nothing when subscriptions are off, there is no live plan, or the brand has none", async () => {
    state.plans = [{ planCode: "GOLD", publishedAt: "2026-12-01T00:00:00Z" }];
    state.enabled = false;
    expect((await urls()).some((url) => url.includes("/subscriptions"))).toBe(false);
    state.enabled = true;
    state.plans = [];
    expect((await urls()).some((url) => url.includes("/subscriptions"))).toBe(false);
    state.plans = [{ planCode: "GOLD", publishedAt: "2026-12-01T00:00:00Z" }];
    state.feature = false;
    expect((await urls()).some((url) => url.includes("/subscriptions"))).toBe(false);
  });
});
