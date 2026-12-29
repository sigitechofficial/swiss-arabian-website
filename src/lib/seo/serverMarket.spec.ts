// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import type { StorefrontMarket } from "@/features/markets/types/market";

const data = vi.hoisted(() => ({
  list: null as null | { siteMarketCode: string | null; defaultMarket: unknown; markets: unknown[] },
}));
vi.mock("@/features/markets/api/markets.service", () => ({
  fetchStorefrontMarkets: async () => {
    if (!data.list) throw new Error("backend away");
    return data.list;
  },
}));
vi.mock("@/lib/api/storefrontHost", async (original) => ({
  ...(await original<typeof import("@/lib/api/storefrontHost")>()),
  resolveStorefrontHost: async () => "swissarabian.com",
}));
const table = vi.hoisted(() => ({ lookup: { status: "unavailable" } as unknown }));
vi.mock("@/lib/site/siteRegistry", async (original) => ({
  ...(await original<typeof import("@/lib/site/siteRegistry")>()),
  lookupSite: async () => table.lookup,
}));

import { resolveCatalogMarketFor } from "./serverMarket";
import { marketLocaleConfig } from "@/lib/i18n/serverLocaleConfig";
import { setSiteParamReader } from "@/lib/site/currentSite";

function market(zoneCode: string, countryCode: string): StorefrontMarket {
  return {
    zoneCode,
    zoneId: `z-${zoneCode}`,
    name: zoneCode,
    countryCode,
    defaultCurrencyCode: "AED",
    isCatalogReady: true,
    languages: [{ locale: "en", languageCode: "en", displayName: "en", isDefault: true }],
    catalogContext: { zoneCode, zoneId: `z-${zoneCode}`, countryCode, currencyCode: "AED" },
  } as unknown as StorefrontMarket;
}

const UAE = market("URD1", "AE");
const KSA = market("KSA", "SA");

afterEach(() => setSiteParamReader(async () => ""));

describe("resolveCatalogMarketFor: the page tree decides the market", () => {
  it("an address that serves several markets: the market of its page tree", async () => {
    data.list = { siteMarketCode: null, defaultMarket: UAE, markets: [UAE, KSA] };
    setSiteParamReader(async () => "swissarabian.com~KSA");
    expect((await resolveCatalogMarketFor("en")).zoneCode).toBe("KSA");
  });

  it("no market in the tree, or one the address does not have: the default market", async () => {
    data.list = { siteMarketCode: null, defaultMarket: UAE, markets: [UAE, KSA] };
    setSiteParamReader(async () => "swissarabian.com");
    expect((await resolveCatalogMarketFor("en")).zoneCode).toBe("URD1");
    setSiteParamReader(async () => "swissarabian.com~QTR");
    expect((await resolveCatalogMarketFor("en")).zoneCode).toBe("URD1");
  });

  it("a market address always serves its own market", async () => {
    data.list = { siteMarketCode: "URD1", defaultMarket: UAE, markets: [UAE, KSA] };
    setSiteParamReader(async () => "uae.swissarabian.com~KSA");
    expect((await resolveCatalogMarketFor("en")).zoneCode).toBe("URD1");
  });
});

describe("the market list cannot be read (the server is away)", () => {
  const languagesNow = async () => marketLocaleConfig((await resolveCatalogMarketFor("en")).siteLanguages);

  it("offers the languages last known for the page's market: French, switched off there, stays away", async () => {
    data.list = null;
    table.lookup = {
      status: "known",
      site: {
        siteMarketCode: null,
        defaultMarketCode: "URD1",
        markets: [
          { zoneCode: "URD1", languages: ["en", "ar", "fr"] },
          { zoneCode: "KSA", languages: ["ar", "en"] },
        ],
      },
    };
    setSiteParamReader(async () => "swissarabian.com~KSA");
    expect(await languagesNow()).toEqual({ locales: ["ar", "en"], defaultLocale: "ar" });
  });

  it("offers the default language alone when nothing is known", async () => {
    data.list = null;
    table.lookup = { status: "unavailable" };
    setSiteParamReader(async () => "swissarabian.com~KSA");
    expect(await languagesNow()).toEqual({ locales: ["en"], defaultLocale: "en" });
  });
});
