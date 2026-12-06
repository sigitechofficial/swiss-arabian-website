import { describe, expect, it, vi } from "vitest";

/** UAE-G371: a Journal post exists in one language: no hreflang to addresses that 404. */
vi.mock("next/headers", () => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock("@/lib/seo/serverMarket", () => ({
  resolveCatalogMarketFor: async () => ({
    zoneCode: "URD1",
    market: { countryCode: "AE" },
    languages: [],
  }),
  loadServerMarkets: async () => ({
    brandDefaultMarketCode: "URD1",
    sharedSiteUrl: null,
    markets: [
      {
        zoneCode: "URD1",
        countryCode: "AE",
        storefrontUrl: "https://uae.example.com",
        languages: [
          { locale: "en", languageCode: "en", isDefault: true },
          { locale: "ar", languageCode: "ar", isDefault: false },
        ],
      },
      {
        zoneCode: "KSA",
        countryCode: "SA",
        storefrontUrl: "https://ksa.example.com",
        languages: [{ locale: "en", languageCode: "en", isDefault: true }],
      },
    ],
  }),
  pageOwnMarketCode: async () => "URD1",
}));
vi.mock("@/lib/i18n/serverLocaleConfig", () => ({
  serverLocaleConfig: async () => ({
    locales: ["en", "ar"],
    defaultLocale: "en",
  }),
}));
vi.mock("@/lib/seo/brandIdentity", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./brandIdentity")>()),
  loadBrandIdentityFor: async () => ({ name: "Brand", names: ["Brand"] }),
}));

import { catalogMetadata } from "./catalogPage";

describe("catalogMetadata for a page in one language (UAE-G371)", () => {
  it("keeps the canonical and names no other language or market", async () => {
    const metadata = await catalogMetadata({
      locale: "ar",
      path: "/ar/blog/oud-notes",
      title: "Oud",
      singleLanguage: true,
    });
    expect(metadata.alternates?.canonical).toBe("/ar/blog/oud-notes");
    expect(metadata.alternates?.languages).toBeUndefined();
    expect(metadata.openGraph?.alternateLocale).toEqual([]);
  });

  it("still names every language for a page that exists in all of them", async () => {
    const metadata = await catalogMetadata({
      locale: "en",
      path: "/collections",
      title: "All",
    });
    expect(
      Object.keys(metadata.alternates?.languages ?? {}).length,
    ).toBeGreaterThan(1);
  });
});
