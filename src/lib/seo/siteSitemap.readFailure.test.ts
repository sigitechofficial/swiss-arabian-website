import { describe, expect, it, vi } from "vitest";

/** UAE-G370: a failed read fails the sitemap, so a partial one is never cached for an hour. */
vi.mock("@/lib/seo/requestOrigin", () => ({
  requestOrigin: async () => "https://uae.sapil.com",
  requestSiteBase: async () => "https://uae.sapil.com",
}));
vi.mock("@/lib/seo/serverMarket", () => ({
  loadServerMarkets: async () => null,
  pageOwnMarketCode: async () => null,
  resolveCatalogMarketFor: async () => ({ zoneCode: "AE", market: null }),
}));
vi.mock("@/lib/brand/features", () => ({ brandFeatureEnabled: () => true, brandLinkEnabled: () => true }));
const { reads, read } = vi.hoisted(() => {
  const reads = { failing: "" };
  const read =
    <T,>(name: string, value: T) =>
    async () => {
      if (reads.failing === name) throw new Error(`${name} 503`);
      return value;
    };
  return { reads, read };
});
vi.mock("@/features/catalog/api/catalog.service", () => ({
  fetchCatalogSitemap: read("catalog", { entries: [], noindexPaths: [] }),
}));
vi.mock("@/features/site-pages/api/sitePages.service", () => ({ fetchSitePages: read("pages", []) }));
vi.mock("@/features/blog/api/blogApi", () => ({ fetchBlogSlugs: read("blog", []) }));
vi.mock("@/features/catalog/api/reviews.service", () => ({
  fetchShopReviewSummary: vi.fn(read("reviews", { summary: { reviewCount: 3 } })),
}));
vi.mock("@/features/stores/api/storesApi", () => ({ fetchStoreSlugs: read("stores", { stores: [], areas: [] }) }));
vi.mock("@/features/subscriptions/api/subscription.api", () => ({
  getSubscriptionSettings: read("subscription settings", { enabled: true }),
  listSubscriptionPlans: read("subscription plans", [{ planCode: "GOLD", publishedAt: "2026-12-01T00:00:00Z" }]),
}));

import { fetchShopReviewSummary } from "@/features/catalog/api/reviews.service";
import { siteSitemap } from "./siteSitemap";

describe("siteSitemap read failures (UAE-G370)", () => {
  it.each(["catalog", "pages", "stores", "reviews", "blog", "subscription settings", "subscription plans"])("fails when the %s read fails", async (name) => {
    reads.failing = name;
    await expect(siteSitemap()).rejects.toThrow(`${name} 503`);
  });

  it("builds when every read succeeds", async () => {
    reads.failing = "";
    await expect(siteSitemap()).resolves.toContainEqual(
      expect.objectContaining({ url: expect.stringMatching(/\/reviews$/) }),
    );
  });

  it("builds without /reviews on a backend from before that page", async () => {
    vi.mocked(fetchShopReviewSummary).mockResolvedValueOnce(null);
    const urls = (await siteSitemap()).map((entry) => entry.url);
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.some((url) => url.endsWith("/reviews"))).toBe(false);
  });
});
