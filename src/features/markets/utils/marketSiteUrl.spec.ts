import { describe, expect, it } from "vitest";
import { analyticsSiteFields } from "@/components/layout/AnalyticsScripts";
import { marketPageUrl, marketSiteUrl, sharedAddressFor } from "./marketSiteUrl";

const here = (pathname: string, search = "", hash = "") => ({
  origin: "https://uae.swissarabian.com",
  pathname,
  search,
  hash,
});

describe("switching market goes to that market's website", () => {
  const ksa = { storefrontUrl: "https://ksa.swissarabian.com" };

  it("keeps the page, language, query and anchor", () => {
    expect(marketSiteUrl(ksa, here("/ar/products/oud", "?size=50", "#reviews"))).toBe(
      "https://ksa.swissarabian.com/ar/products/oud?size=50#reviews",
    );
    expect(marketSiteUrl(ksa, here("/"))).toBe("https://ksa.swissarabian.com/");
  });

  it("checkout and order pages land on that market's bag", () => {
    expect(marketSiteUrl(ksa, here("/ar/checkout", "?step=2"))).toBe("https://ksa.swissarabian.com/ar/cart");
    expect(marketSiteUrl(ksa, here("/order-confirmation/123"))).toBe("https://ksa.swissarabian.com/cart");
  });

  it("stays put for this website or a market without its own website", () => {
    expect(marketSiteUrl({ storefrontUrl: "https://uae.swissarabian.com" }, here("/"))).toBeNull();
    expect(marketSiteUrl({ storefrontUrl: null }, here("/"))).toBeNull();
    expect(marketSiteUrl({ storefrontUrl: "not a url" }, here("/"))).toBeNull();
  });
});

describe("switching to a market the brand's shared address serves", () => {
  const kwt = { zoneCode: "KWT", storefrontUrl: null, onSharedAddress: true };
  const SHARED = "https://swissarabian.com";

  it("from a market website: the shared address opened in that market, same page", () => {
    expect(marketPageUrl(kwt, SHARED, here("/ar/products/oud", "?size=50"))).toBe(
      "https://swissarabian.com/~KWT/ar/products/oud?size=50",
    );
    expect(marketPageUrl(kwt, SHARED, here("/checkout"))).toBe("https://swissarabian.com/~KWT/cart");
  });

  it("on the shared address, another market's page goes to this market's /~CODE address", () => {
    const onShared = (pathname: string) => ({ ...here(pathname), origin: SHARED });
    expect(marketPageUrl(kwt, SHARED, onShared("/~QAT/ar/collections"))).toBe(
      "https://swissarabian.com/~KWT/ar/collections",
    );
    // Already this market's address: nothing to switch.
    expect(marketPageUrl(kwt, SHARED, onShared("/~KWT/ar/collections"))).toBeNull();
  });

  it("with no shared address, or a market it does not serve, the switch happens on the page", () => {
    expect(marketPageUrl(kwt, null, here("/"))).toBeNull();
    expect(marketPageUrl({ ...kwt, onSharedAddress: false }, SHARED, here("/"))).toBeNull();
  });

  it("a market with a website of its own still goes there", () => {
    expect(
      marketPageUrl({ zoneCode: "KSA", storefrontUrl: "https://ksa.swissarabian.com" }, SHARED, here("/")),
    ).toBe("https://ksa.swissarabian.com/");
  });
});

describe("the shared address the picker uses (UAE C80)", () => {
  const ORIGIN = "https://shop-dev.example.test";

  it("is the backend's shared address when it names one", () => {
    expect(sharedAddressFor({ siteMarketCode: null, sharedSiteUrl: "https://swissarabian.com" }, ORIGIN)).toBe(
      "https://swissarabian.com",
    );
    expect(sharedAddressFor({ siteMarketCode: "KSA", sharedSiteUrl: "https://swissarabian.com" }, ORIGIN)).toBe(
      "https://swissarabian.com",
    );
  });

  it("is this address when it has no market of its own, as the proxy reads it", () => {
    expect(sharedAddressFor({ siteMarketCode: null, sharedSiteUrl: null }, ORIGIN)).toBe(ORIGIN);
  });

  it("is none on a market website the backend gives no shared address, or before the list loads", () => {
    expect(sharedAddressFor({ siteMarketCode: "KSA", sharedSiteUrl: null }, ORIGIN)).toBeNull();
    expect(sharedAddressFor(undefined, ORIGIN)).toBeNull();
  });

  it("switching on such an address goes to the market's /~CODE page, same page and language", () => {
    const kwt = { zoneCode: "KWT", storefrontUrl: null, onSharedAddress: true };
    const shared = sharedAddressFor({ siteMarketCode: null, sharedSiteUrl: null }, ORIGIN);
    expect(
      marketPageUrl(kwt, shared, { origin: ORIGIN, pathname: "/~URD1/ar/collections/women", search: "?page=2" }),
    ).toBe(`${ORIGIN}/~KWT/ar/collections/women?page=2`);
  });
});

describe("analytics site context", () => {
  it("names website, market, country, currency and language (empty values left out)", () => {
    expect(
      analyticsSiteFields({
        siteHost: "ksa.swissarabian.com",
        market: "KSA",
        country: "SA",
        currency: "SAR",
        language: "ar",
      }),
    ).toEqual({
      site_host: "ksa.swissarabian.com",
      market: "KSA",
      market_country: "SA",
      currency: "SAR",
      site_language: "ar",
    });
    expect(analyticsSiteFields({ siteHost: null, market: null, country: null, currency: null, language: "en" })).toEqual({
      site_language: "en",
    });
    expect(analyticsSiteFields(undefined)).toEqual({});
  });
});

describe("locally, market websites map to their local aliases", () => {
  it("public address → configured *.localhost alias on the same port", async () => {
    const { localSiteUrl } = await import("@/lib/storefront/localStorefront");
    const aliases = "sa=SWISS_ARABIAN@uae.swissarabian.com,ksa=SWISS_ARABIAN@ksa.swissarabian.com";
    expect(
      localSiteUrl("https://ksa.swissarabian.com/", "http://sa.localhost:3004", { appEnv: "local", aliases }),
    ).toBe("http://ksa.localhost:3004/");
    // Not local, no alias, or not on a local address: unchanged.
    expect(
      localSiteUrl("https://ksa.swissarabian.com/", "http://sa.localhost:3004", { appEnv: "production", aliases }),
    ).toBe("https://ksa.swissarabian.com/");
    expect(
      localSiteUrl("https://qa.swissarabian.com/", "http://sa.localhost:3004", { appEnv: "local", aliases }),
    ).toBe("https://qa.swissarabian.com/");
    expect(
      localSiteUrl("https://ksa.swissarabian.com/", "https://uae.swissarabian.com", { appEnv: "local", aliases }),
    ).toBe("https://ksa.swissarabian.com/");
  });
});
