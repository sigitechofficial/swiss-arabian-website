import { describe, expect, it, vi } from "vitest";

/**
 * UAE-G359: on a brand with several market websites, a text page published in English only must
 * not name its Arabic address in hreflang (that address redirects to the English page).
 */
vi.mock("@/lib/seo/requestOrigin", () => ({
  requestOrigin: async () => "https://kw.swissarabian.com",
  requestSiteBase: async () => "https://kw.swissarabian.com",
}));
const languages = [
  { locale: "en", languageCode: "en", displayName: null, isDefault: true },
  { locale: "ar", languageCode: "ar", displayName: null, isDefault: false },
];
vi.mock("@/lib/seo/serverMarket", () => ({
  loadServerMarkets: async () => ({
    siteMarketCode: "KWT",
    sharedSiteUrl: null,
    brandDefaultMarketCode: "URD1",
    markets: [
      { zoneCode: "URD1", countryCode: "AE", storefrontUrl: "https://uae.swissarabian.com", languages },
      { zoneCode: "KWT", countryCode: "KW", storefrontUrl: "https://kw.swissarabian.com", languages },
    ],
  }),
  pageOwnMarketCode: async () => "KWT",
  resolveCatalogMarketFor: async () => ({ zoneCode: "KWT", market: null, languages: ["en", "ar"] }),
}));
vi.mock("@/lib/seo/marketAlternates", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./marketAlternates")>();
  return { ...actual, catalogPathsOf: async () => new Set<string>() };
});
vi.mock("@/lib/seo/servedLanguages", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./servedLanguages")>();
  return { ...actual, homeServedLanguages: async (site: { languages: string[] }) => site.languages };
});
vi.mock("@/lib/brand/features", () => ({ brandFeatureEnabled: () => false, brandLinkEnabled: () => true }));
vi.mock("@/features/catalog/api/catalog.service", () => ({
  fetchCatalogSitemap: async () => ({ entries: [], noindexPaths: [] }),
}));
vi.mock("@/features/site-pages/api/sitePages.service", () => ({
  fetchSitePages: async () => [
    { kind: "PAGE", handle: "gift-wrapping", path: "/pages/gift-wrapping", locales: ["en"], updatedAt: "2026-11-01" },
  ],
}));
vi.mock("@/features/blog/api/blogApi", () => ({ fetchBlogSlugs: async () => [] }));
vi.mock("@/features/stores/api/storesApi", () => ({ fetchStoreSlugs: async () => ({ stores: [], areas: [] }) }));

import { siteSitemap } from "./siteSitemap";

describe("sitemap hreflang for text pages across market websites (UAE-G359)", () => {
  it("names only the languages a text page is published in", async () => {
    const entries = await siteSitemap();
    const page = entries.filter((entry) => entry.url.endsWith("/pages/gift-wrapping"));
    expect(page.map((entry) => entry.url)).toEqual(["https://kw.swissarabian.com/pages/gift-wrapping"]);
    const alternates = page[0]?.alternates?.languages ?? {};
    expect(Object.keys(alternates).some((code) => code.startsWith("ar"))).toBe(false);
    expect(Object.values(alternates)).not.toContain("https://kw.swissarabian.com/ar/pages/gift-wrapping");
    expect(Object.values(alternates)).toContain("https://kw.swissarabian.com/pages/gift-wrapping");
  });
});
