import { afterEach, describe, expect, it, vi } from "vitest";
import { hostFromSiteKey, normalizeSiteHost, siteKeyFromHost, siteOriginFor } from "./siteKey";
import {
  clearSiteCache,
  lookupSite,
  marketForCountry,
  marketForVisitor,
  marketSiteForVisitor,
  type SiteInfo,
  type SiteMarket,
} from "./siteRegistry";
import { assertEdgeConfigured, edgeCheck, visitorCountry } from "./edge";
import { siteInfo, siteMarket } from "./testing/siteMarket.fixture";

describe("site key (the address's internal route segment)", () => {
  it("round-trips hosts with and without a port", () => {
    expect(siteKeyFromHost("ksa.swissarabian.com")).toBe("ksa.swissarabian.com");
    expect(siteKeyFromHost("sp.localhost:3045")).toBe("sp.localhost__3045");
    expect(hostFromSiteKey("sp.localhost__3045")).toBe("sp.localhost:3045");
    expect(hostFromSiteKey("KSA.swissarabian.com")).toBe("ksa.swissarabian.com");
  });

  it("refuses anything that is not a plain host", () => {
    for (const bad of ["", "a/b", "evil.com:1:2", "..", ".x.com", "x..com", "a b", "x.com__", "%2e%2e"]) {
      expect(hostFromSiteKey(bad)).toBeNull();
    }
    expect(normalizeSiteHost("Shop.Example.com., edge")).toBe("shop.example.com");
    expect(normalizeSiteHost("evil.com/path")).toBeNull();
  });

  it("uses http only for local addresses", () => {
    expect(siteOriginFor("ksa.swissarabian.com")).toBe("https://ksa.swissarabian.com");
    expect(siteOriginFor("sp.localhost:3045")).toBe("http://sp.localhost:3045");
  });
});

const ROOT: SiteInfo = siteInfo({
  host: "swissarabian.com",
  brandCode: "SWISS_ARABIAN",
  storefrontCode: "sa_web",
  siteMarketCode: null,
  defaultMarketCode: "URD1",
  markets: [
    siteMarket({ zoneCode: "URD1", countryCode: "AE", storefrontUrl: "https://uae.swissarabian.com", languages: ["en", "ar"] }),
    siteMarket({ zoneCode: "KSA", countryCode: "SA", storefrontUrl: "https://ksa.swissarabian.com", languages: ["en", "ar"] }),
    siteMarket({ zoneCode: "QTR", countryCode: "QA", storefrontUrl: null, languages: ["en"] }),
  ],
});

describe("root domain → market website", () => {
  it("prefers the visitor's earlier market, then their country, then the default", () => {
    expect(marketSiteForVisitor(ROOT, { zoneCode: "KSA", country: "AE" })).toBe("https://ksa.swissarabian.com");
    expect(marketSiteForVisitor(ROOT, { country: "SA" })).toBe("https://ksa.swissarabian.com");
    expect(marketSiteForVisitor(ROOT, { country: "DE" })).toBe("https://uae.swissarabian.com");
  });

  it("never sends to a market without its own website, nor away from a market website", () => {
    expect(marketSiteForVisitor(ROOT, { zoneCode: "QTR", country: "QA" })).toBe("https://uae.swissarabian.com");
    expect(marketSiteForVisitor({ ...ROOT, siteMarketCode: "URD1" }, { country: "SA" })).toBeNull();
    expect(
      marketSiteForVisitor({ ...ROOT, markets: ROOT.markets.map((m) => ({ ...m, storefrontUrl: null })) }, {}),
    ).toBeNull();
  });

  it("reads the visitor's country from Front Door's header only", () => {
    expect(visitorCountry(new Headers({ "x-client-country": "sa" }))).toBe("SA");
    // Front Door's "no market country" value, and any other hosting's headers.
    expect(visitorCountry(new Headers({ "x-client-country": "ZZ" }))).toBeNull();
    expect(visitorCountry(new Headers({ "x-vercel-ip-country": "SA", "cf-ipcountry": "SA" }))).toBeNull();
    expect(visitorCountry(new Headers())).toBeNull();
  });
});

/** 890: Sapil UAE and Sapil Global both have the country AE. Made-up codes: none of them means anything. */
describe("the visitor's market by country", () => {
  const shared = { onSharedAddress: true };
  const world = siteMarket({ zoneCode: "A_WORLD", countryCode: "AE", manyCountries: true, ...shared });
  const own = siteMarket({ zoneCode: "Z_OWN", countryCode: "AE", ...shared });
  const india = siteMarket({ zoneCode: "M_IN", countryCode: "IN", ...shared });
  const at = (markets: SiteMarket[], extra: Partial<SiteInfo> = {}) =>
    siteInfo({
      host: "sapil.com",
      brandCode: "SAPIL",
      storefrontCode: "sapil_web",
      siteMarketCode: null,
      defaultMarketCode: "M_IN",
      sharedSiteUrl: "https://sapil.com",
      markets,
      ...extra,
    });
  /** The brand's main address, which is India's own website and sends visitors on. */
  const main = (markets: SiteMarket[]) =>
    at(markets, { siteMarketCode: "M_IN", brandDomain: "sapil.com", mainAddressVisitors: "REDIRECT" });
  const visit = (site: SiteInfo, country: string, zoneCode?: string) =>
    marketForVisitor(site, { country, zoneCode })?.zoneCode ?? null;

  it.each([
    ["Global first", [world, own, india]],
    ["Global last", [india, own, world]],
  ])("is the country's own, never the one of many countries: %s", (_order, markets) => {
    expect(visit(at(markets), "AE")).toBe("Z_OWN");
    expect(marketForCountry(at(markets), "AE")).toBe("Z_OWN");
    expect(visit(main(markets), "AE")).toBe("Z_OWN");
    expect(visit(main(markets), "IN")).toBeNull();
    // A saved choice wins; a country without a market gets the brand's default.
    expect(visit(at(markets), "AE", "A_WORLD")).toBe("A_WORLD");
    expect(visit(at(markets), "DE")).toBe("M_IN");
    expect(marketForCountry(at(markets), "DE")).toBeNull();
  });

  it("passes over a market that cannot be reached, for the next one of that country", () => {
    const markets = [{ ...own, onSharedAddress: false }, world, india];
    expect(visit(at(markets), "AE")).toBe("A_WORLD");
    expect(marketForCountry(at(markets), "AE")).toBe("A_WORLD");
    expect(visit(main(markets), "AE")).toBe("A_WORLD");
    // A saved choice that cannot be reached: the visitor's country, as on a first visit.
    expect(visit(at([own, { ...world, onSharedAddress: false }, india]), "AE", "A_WORLD")).toBe("Z_OWN");
  });

  it.each([
    ["two own markets", own, { ...own, zoneCode: "B_OWN" }],
    ["two of many countries", { ...world, zoneCode: "Z_OWN" }, { ...world, zoneCode: "B_OWN" }],
  ])("of %s takes the brand's default, else the lower code, whatever the order", (_what, one, two) => {
    for (const markets of [[one, two], [two, one]]) {
      expect(marketForCountry(at(markets, { defaultMarketCode: "Z_OWN" }), "AE")).toBe("Z_OWN");
      expect(marketForCountry(at(markets), "AE")).toBe("B_OWN");
    }
  });

  it("gives a US visitor the default while the US market is off: the server leaves it out", () => {
    const us = siteMarket({ zoneCode: "M_US", countryCode: "US", ...shared });
    expect(visit(at([world, own, india, us]), "US")).toBe("M_US");
    expect(visit(at([world, own, india]), "US")).toBe("M_IN");
  });

  it("is unchanged for the six markets of Swiss Arabian", () => {
    const countries = { GLOBAL: "US", KSA: "SA", KWT: "KW", OMN: "OM", QTR: "QA", URD1: "AE" };
    const markets = Object.entries(countries).map(([zoneCode, countryCode]) =>
      siteMarket({ zoneCode, countryCode, manyCountries: zoneCode === "GLOBAL", ...shared }),
    );
    const site = at(markets, { defaultMarketCode: "URD1" });
    for (const [zoneCode, country] of Object.entries(countries)) {
      expect(visit(site, country)).toBe(zoneCode);
      expect(marketForCountry(site, country)).toBe(zoneCode);
    }
    expect(visit(site, "DE")).toBe("URD1");
  });
});

describe("hosting edge (Front Door) trust", () => {
  const prod = { trustedEdgeIds: "11111111-aaaa, 22222222-bbbb", appEnv: "production" };

  it("trusts only requests carrying one of the configured Front Door ids", () => {
    expect(edgeCheck(new Headers({ "x-azure-fdid": "22222222-BBBB" }), prod)).toBe("trusted");
    expect(edgeCheck(new Headers({ "x-azure-fdid": "33333333-cccc" }), prod)).toBe("untrusted");
    // Reaching the app directly (no Front Door): refused.
    expect(edgeCheck(new Headers(), prod)).toBe("untrusted");
  });

  it("staging and production without an edge configured are refused, never open", () => {
    expect(edgeCheck(new Headers(), { trustedEdgeIds: "", appEnv: "production" })).toBe("misconfigured");
    expect(edgeCheck(new Headers(), { trustedEdgeIds: " ", appEnv: "staging" })).toBe("misconfigured");
    expect(() => assertEdgeConfigured({ trustedEdgeIds: "", appEnv: "production" })).toThrow(/TRUSTED_EDGE_IDS/);
    expect(() => assertEdgeConfigured(prod)).not.toThrow();
  });

  it("local and dev may run without an edge", () => {
    expect(edgeCheck(new Headers(), { trustedEdgeIds: "", appEnv: "local" })).toBe("trusted");
    expect(edgeCheck(new Headers(), { trustedEdgeIds: "", appEnv: "dev" })).toBe("trusted");
    expect(() => assertEdgeConfigured({ trustedEdgeIds: "", appEnv: "dev" })).not.toThrow();
  });
});

describe("site lookup (backend address table, cached)", () => {
  afterEach(() => {
    clearSiteCache();
    vi.unstubAllGlobals();
  });

  it("knows an address, remembers it, and asks with the address", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: ROOT }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    expect(await lookupSite("swissarabian.com")).toEqual({ status: "known", site: ROOT });
    await lookupSite("swissarabian.com");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((fetchMock.mock.calls[0]![1] as RequestInit).headers).toEqual({
      "x-storefront-host": "swissarabian.com",
    });
  });

  it("an unknown address is unknown; an outage is never cached as unknown", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 404 })));
    expect(await lookupSite("evil.example")).toEqual({ status: "unknown" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect(await lookupSite("new.example")).toEqual({ status: "unavailable" });
    // Next request tries again (no cached outage).
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: ROOT }), { status: 200 })),
    );
    expect((await lookupSite("new.example")).status).toBe("known");
  });

  it("requests arriving during the first load wait for it, with one call to the backend", async () => {
    let answer!: (response: Response) => void;
    const fetchMock = vi.fn(() => new Promise<Response>((resolve) => (answer = resolve)));
    vi.stubGlobal("fetch", fetchMock);
    const lookups = [lookupSite("swissarabian.com"), lookupSite("swissarabian.com"), lookupSite("SwissArabian.com")];
    answer(new Response(JSON.stringify({ data: ROOT }), { status: 200 }));
    expect((await Promise.all(lookups)).map((l) => l.status)).toEqual(["known", "known", "known"]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
