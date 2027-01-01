import { describe, expect, it } from "vitest";
import { countryDisplayName, countryMarketSuggestion, marketDisplayName } from "./countryMarketSuggestion";
import { firstVisitMarket, marketForCountry, type SiteMarket } from "@/lib/site/siteRegistry";
import { siteMarket } from "@/lib/site/testing/siteMarket.fixture";

const base = {
  countryMarket: "KSA",
  currentMarket: "URD1",
  offered: ["URD1", "KSA"],
  declined: null,
  pathname: "/ar/collections",
};

describe("countryMarketSuggestion", () => {
  it("suggests the country's market when it differs from the one in use", () => {
    expect(countryMarketSuggestion(base)).toBe("KSA");
  });
  it("says nothing when the shopper is already in it, or there is no country market", () => {
    expect(countryMarketSuggestion({ ...base, currentMarket: "KSA" })).toBeNull();
    expect(countryMarketSuggestion({ ...base, countryMarket: null })).toBeNull();
    expect(countryMarketSuggestion({ ...base, currentMarket: null })).toBeNull();
  });
  it("does not ask again after the shopper said no to that market, but asks for another", () => {
    expect(countryMarketSuggestion({ ...base, declined: "KSA" })).toBeNull();
    expect(
      countryMarketSuggestion({ ...base, countryMarket: "OMN", offered: [...base.offered, "OMN"], declined: "KSA" }),
    ).toBe("OMN");
  });
  it("only suggests markets the picker offers (live, ready)", () => {
    expect(countryMarketSuggestion({ ...base, offered: ["URD1"] })).toBeNull();
  });
  it("never interrupts checkout", () => {
    expect(countryMarketSuggestion({ ...base, pathname: "/checkout" })).toBeNull();
    expect(countryMarketSuggestion({ ...base, pathname: "/ar/checkout/payment" })).toBeNull();
    expect(countryMarketSuggestion({ ...base, pathname: "/products/checkout-oud" })).toBe("KSA");
  });
});

describe("countryDisplayName", () => {
  it("names the country in the page's language", () => {
    expect(countryDisplayName("SA", "en")).toBe("Saudi Arabia");
    expect(countryDisplayName("sa", "ar")).toMatch(/السعودية/);
    expect(countryDisplayName(undefined, "en")).toBeNull();
  });
});

const markets: SiteMarket[] = [
  siteMarket({ zoneCode: "URD1", countryCode: "AE", storefrontUrl: null, languages: ["en"] }),
  siteMarket({ zoneCode: "KSA", countryCode: "sa", storefrontUrl: null, languages: ["en"] }),
  siteMarket({ zoneCode: "OMN", countryCode: "OM", storefrontUrl: "https://omn.example.com", languages: ["en"] }),
];

describe("marketForCountry", () => {
  it("on an address with all markets: the country's market", () => {
    const site = { siteMarketCode: null, sharedSiteUrl: null, markets };
    expect(marketForCountry(site, "SA")).toBe("KSA");
    expect(marketForCountry(site, "QA")).toBeNull();
    expect(marketForCountry(site, null)).toBeNull();
  });
  it("on a market website: only its own market and markets with a website", () => {
    const site = { siteMarketCode: "URD1", sharedSiteUrl: null, markets };
    expect(marketForCountry(site, "AE")).toBe("URD1");
    expect(marketForCountry(site, "OM")).toBe("OMN");
    expect(marketForCountry(site, "SA")).toBeNull();
  });
});

describe("firstVisitMarket", () => {
  it("only for a visitor with no market yet, on an address with all markets", () => {
    expect(firstVisitMarket({ siteMarketCode: null }, { savedZone: null, countryMarket: "KSA" })).toBe("KSA");
    expect(firstVisitMarket({ siteMarketCode: null }, { savedZone: "URD1", countryMarket: "KSA" })).toBeNull();
    expect(firstVisitMarket({ siteMarketCode: "URD1" }, { savedZone: null, countryMarket: "KSA" })).toBeNull();
    expect(firstVisitMarket({ siteMarketCode: null }, { savedZone: null, countryMarket: null })).toBeNull();
  });
});

describe("marketDisplayName (owner 2026-12-12: localise names)", () => {
  it("keeps the admin's English name on English pages", () => {
    expect(marketDisplayName({ name: "UAE", countryCode: "AE", nameTranslations: { ar: "الإمارات" } }, "en-AE")).toBe("UAE");
  });
  it("names a one-country market in the page's language", () => {
    expect(marketDisplayName({ name: "Kuwait", countryCode: "KW", nameTranslations: {}, nameCountryCode: "KW" }, "ar")).toBe("الكويت");
  });
  it("keeps the admin name for a market of several countries or an unknown one", () => {
    expect(marketDisplayName({ name: "Global", countryCode: null }, "ar")).toBe("Global");
    // Global has a nominal country: only the backend knows it is not named after it.
    expect(marketDisplayName({ name: "Global", countryCode: "US", nameCountryCode: null }, "ar")).toBe("Global");
  });
  it("shows the name typed for the language first, in any language", () => {
    const uae = { name: "UAE", countryCode: "AE", nameCountryCode: "AE", nameTranslations: { ar: "الإمارات", "pt-br": "Emirados" } };
    expect(marketDisplayName(uae, "ar-AE")).toBe("الإمارات");
    expect(marketDisplayName(uae, "pt_BR")).toBe("Emirados");
    expect(marketDisplayName(uae, "fr")).toBe("Émirats arabes unis");
  });
  it("reads the delivery countries while the backend does not say which country it is", () => {
    expect(marketDisplayName({ name: "Kuwait", countryCode: "KW" }, "ar")).toBe("الكويت");
    expect(marketDisplayName({ name: "Global", countryCode: "US", delivery: { countryCodes: ["GB", "US"] } }, "ar")).toBe("Global");
  });
});
