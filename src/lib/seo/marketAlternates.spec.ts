import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

import { fallbackLocaleConfig } from "@/lib/i18n/locales";
import { buildMarketHreflang, marketSites, pathExistsIn, type MarketSite } from "./marketAlternates";
import { sitemapXml } from "./siteSitemap";
import type { StorefrontMarketListResponse } from "@/features/markets/types/market";

const UAE: MarketSite = {
  zoneCode: "URD1",
  countryCode: "AE",
  origin: "https://uae.swissarabian.com",
  host: "uae.swissarabian.com",
  basePath: "",
  languages: ["en", "ar"],
};
const KSA: MarketSite = {
  zoneCode: "KSA",
  countryCode: "SA",
  origin: "https://ksa.swissarabian.com",
  host: "ksa.swissarabian.com",
  basePath: "",
  languages: ["en", "ar"],
};
/** A market without a website of its own, served by the shared address at /~KWT. */
const KWT: MarketSite = {
  zoneCode: "KWT",
  countryCode: "KW",
  origin: "https://swissarabian.com",
  host: "swissarabian.com",
  basePath: "/~KWT",
  languages: ["en", "ar"],
};

describe("hreflang across market websites", () => {
  it("links the same page on every market website where it exists, x-default on the default market", () => {
    const languages = buildMarketHreflang({
      path: "/ar/products/oud",
      ownZoneCode: "KSA",
      defaultZoneCode: "URD1",
      sites: [UAE, KSA],
      catalogPaths: new Map([["URD1", new Set(["/products/oud"])]]),
    });
    expect(languages).toEqual({
      "en-AE": "https://uae.swissarabian.com/products/oud",
      "ar-AE": "https://uae.swissarabian.com/ar/products/oud",
      // This website's own addresses stay relative (metadataBase).
      "ar-SA": "/ar/products/oud",
      "en-SA": "/products/oud",
      "x-default": "https://uae.swissarabian.com/products/oud",
    });
  });

  it("names only the languages each market publishes the page in (UAE-G179)", () => {
    // UAE has no Arabic homepage published: /ar redirects to /, so it is not named.
    const languages = buildMarketHreflang({
      path: "/",
      ownZoneCode: "KSA",
      defaultZoneCode: "URD1",
      sites: [UAE, KSA],
      catalogPaths: new Map(),
      servedLanguages: new Map([
        ["URD1", ["en"]],
        ["KSA", null],
      ]),
    });
    expect(languages).toEqual({
      "en-AE": "https://uae.swissarabian.com",
      "en-SA": "/",
      "ar-SA": "/ar",
      "x-default": "https://uae.swissarabian.com",
    });
  });

  it("does not name a market where the product is not sold (or its catalog cannot be read)", () => {
    const missing = buildMarketHreflang({
      path: "/products/ksa-only",
      ownZoneCode: "KSA",
      defaultZoneCode: "URD1",
      sites: [UAE, KSA],
      catalogPaths: new Map([["URD1", new Set(["/products/oud"])]]),
    });
    expect(missing).toEqual({ "ar-SA": "/ar/products/ksa-only", "en-SA": "/products/ksa-only" });
    expect(pathExistsIn("/products/oud", null)).toBe(false);
  });

  it("fixed pages exist everywhere; CMS pages stay on their own website", () => {
    expect(pathExistsIn("/", null)).toBe(true);
    expect(pathExistsIn("/collections", null)).toBe(true);
    expect(pathExistsIn("/pages/our-story", new Set(["/pages/our-story"]))).toBe(false);
  });

  it("is off when the address is not a market website or there is no other market website", () => {
    const base = { path: "/", defaultZoneCode: "URD1", catalogPaths: new Map() };
    expect(buildMarketHreflang({ ...base, ownZoneCode: "QTR", sites: [UAE, KSA] })).toBeNull();
    expect(buildMarketHreflang({ ...base, ownZoneCode: "KSA", sites: [KSA] })).toBeNull();
  });

  it("market websites come from the markets list (markets without an address are left out)", () => {
    const list = {
      markets: [
        {
          zoneCode: "KSA",
          countryCode: "sa",
          storefrontUrl: "https://ksa.swissarabian.com",
          languages: [
            { locale: "en-SA", languageCode: "en", displayName: null, isDefault: false },
            { locale: "ar-SA", languageCode: "ar", displayName: null, isDefault: true },
          ],
          siteLanguages: ["ar", "en"],
        },
        { zoneCode: "QTR", countryCode: "QA", storefrontUrl: null, languages: [], siteLanguages: [] },
      ],
    } as unknown as StorefrontMarketListResponse;
    // Each website language with the code the market publishes content under (UAE-G179).
    expect(marketSites(list)).toEqual([
      { ...KSA, languages: ["ar", "en"], contentLanguages: { ar: "ar-SA", en: "en-SA" } },
    ]);
  });

  it("a market the shared address serves is at its /~CODE address there; one whose own address is pending is not", () => {
    const list = {
      sharedSiteUrl: "https://swissarabian.com",
      markets: [
        { zoneCode: "KWT", countryCode: "kw", storefrontUrl: null, onSharedAddress: true, languages: [] },
        { zoneCode: "QTR", countryCode: "QA", storefrontUrl: null, onSharedAddress: false, languages: [] },
      ],
    } as unknown as StorefrontMarketListResponse;
    expect(marketSites(list)).toEqual([
      {
        ...KWT,
        languages: [...fallbackLocaleConfig().locales],
        contentLanguages: Object.fromEntries(fallbackLocaleConfig().locales.map((code) => [code, code])),
      },
    ]);
    // Without a live shared address it cannot be linked.
    expect(marketSites({ ...list, sharedSiteUrl: null })).toEqual([]);
  });
});

describe("hreflang with markets on the shared address (/~CODE)", () => {
  it("market websites name the shared address's markets at their /~CODE addresses", () => {
    const languages = buildMarketHreflang({
      path: "/ar/products/oud",
      ownZoneCode: "URD1",
      defaultZoneCode: "URD1",
      sites: [UAE, KWT],
      catalogPaths: new Map([["KWT", new Set(["/products/oud"])]]),
    });
    expect(languages).toEqual({
      "en-AE": "/products/oud",
      "ar-AE": "/ar/products/oud",
      "en-KW": "https://swissarabian.com/~KWT/products/oud",
      "ar-KW": "https://swissarabian.com/~KWT/ar/products/oud",
      "x-default": "/products/oud",
    });
  });

  it("a page under /~KWT keeps its own addresses relative (metadataBase carries /~KWT) and names the others", () => {
    const languages = buildMarketHreflang({
      path: "/",
      ownZoneCode: "KWT",
      defaultZoneCode: "URD1",
      sites: [UAE, KWT],
      catalogPaths: new Map(),
    });
    expect(languages).toEqual({
      "en-AE": "https://uae.swissarabian.com",
      "ar-AE": "https://uae.swissarabian.com/ar",
      "en-KW": "/",
      "ar-KW": "/ar",
      "x-default": "https://uae.swissarabian.com",
    });
  });
});

describe("sitemap XML", () => {
  it("writes hreflang links and escapes addresses", () => {
    const xml = sitemapXml([
      {
        url: "https://ksa.swissarabian.com/products/a&b",
        lastModified: "2026-11-01T00:00:00.000Z",
        alternates: { languages: { "en-SA": "https://ksa.swissarabian.com/products/a&b" } },
      },
    ]);
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(xml).toContain("<loc>https://ksa.swissarabian.com/products/a&amp;b</loc>");
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="en-SA" href="https://ksa.swissarabian.com/products/a&amp;b" />',
    );
    expect(xml).toContain("<lastmod>2026-11-01T00:00:00.000Z</lastmod>");
  });
});

describe("hreflang when a market website's default language is not English", () => {
  it("leaves that market's default unprefixed and prefixes its other languages", () => {
    const arabicKsa: MarketSite = { ...KSA, languages: ["ar", "en"] };
    const languages = buildMarketHreflang({
      path: "/products/oud",
      ownZoneCode: "URD1",
      defaultZoneCode: "KSA",
      sites: [UAE, arabicKsa],
      catalogPaths: new Map([["KSA", new Set(["/products/oud"])]]),
    });
    expect(languages).toEqual({
      "en-AE": "/products/oud",
      "ar-AE": "/ar/products/oud",
      "ar-SA": "https://ksa.swissarabian.com/products/oud",
      "en-SA": "https://ksa.swissarabian.com/en/products/oud",
      "x-default": "https://ksa.swissarabian.com/products/oud",
    });
  });
});

describe("market website languages follow each market (any language)", () => {
  // `siteLanguages` is the backend's one ordered list (UAE-G458); the rows only name languages.
  const market = (zoneCode: string, languages: Array<{ locale: string; isDefault: boolean }>, siteLanguages: string[]) => ({
    zoneCode,
    countryCode: "fr",
    storefrontUrl: `https://${zoneCode.toLowerCase()}.example.com`,
    languages: languages.map((l) => ({ ...l, languageCode: l.locale.split("-")[0], displayName: null })),
    siteLanguages,
  });

  it("a French-default market is published in French first, not English", () => {
    const list = {
      markets: [market("FRA", [{ locale: "en", isDefault: false }, { locale: "fr-FR", isDefault: true }], ["fr", "en"])],
    } as unknown as StorefrontMarketListResponse;
    expect(marketSites(list)[0]!.languages).toEqual(["fr", "en"]);
  });

  it("a market with none of the website's languages uses the website fallback, not a fixed English", () => {
    const list = {
      markets: [market("DEU", [{ locale: "de", isDefault: true }], ["de"])],
    } as unknown as StorefrontMarketListResponse;
    expect(marketSites(list)[0]!.languages).toEqual([...fallbackLocaleConfig().locales]);
  });

  it("follows the backend's order, never re-sorting the market's rows (UAE-G458)", () => {
    // The rows' default flag says French; the backend's list (also the proxy's) puts English first.
    const list = {
      markets: [market("FRA", [{ locale: "en", isDefault: false }, { locale: "fr-FR", isDefault: true }], ["en", "fr"])],
    } as unknown as StorefrontMarketListResponse;
    expect(marketSites(list)[0]!.languages).toEqual(["en", "fr"]);
  });
});

describe("Journal articles across market websites (G1149)", () => {
  it("names every market that publishes the article, in the languages it is written in there", async () => {
    const answers: Record<string, unknown> = {
      "ksa.swissarabian.com": [{ slug: "oud-guide", alternates: [{ language: "en", slug: "oud-guide" }] }],
      "swissarabian.com": [{ slug: "other-article", alternates: [{ language: "en", slug: "other-article" }] }],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init: { headers: Record<string, string> }) =>
        Promise.resolve({ ok: true, json: () => Promise.resolve(answers[init.headers["x-storefront-host"]]) }),
      ),
    );
    const { blogArticleHreflang } = await import("./marketAlternates");
    const map = await blogArticleHreflang({
      slug: "oud-guide",
      ownZoneCode: "URD1",
      defaultZoneCode: "URD1",
      sites: [UAE, KSA, KWT],
      ownLanguages: ["en", "ar"],
    });
    vi.unstubAllGlobals();
    // Own market in both languages, Saudi Arabia in English only, Kuwait not at all.
    expect(Object.keys(map ?? {}).sort()).toEqual(["ar-AE", "en-AE", "en-SA", "x-default"]);
    expect(map?.["en-SA"]).toBe("https://ksa.swissarabian.com/blog/oud-guide");
    expect(map?.["en-AE"]).toBe("/blog/oud-guide");
  });

  it("an article is checked against each market's own articles", () => {
    expect(pathExistsIn("/blog/oud-guide", new Set(["/blog/oud-guide"]))).toBe(true);
    expect(pathExistsIn("/blog/oud-guide", new Set())).toBe(false);
    // The feed and the list pages are not articles.
    expect(pathExistsIn("/blog/feed", new Set(["/blog/feed"]))).toBe(false);
  });
});
