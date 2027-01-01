// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({
  unstable_cache: (fn: () => unknown, keys: string[], options: { tags: string[]; revalidate: number }) => {
    cacheCalls.push({ keys, options });
    return fn;
  },
  revalidateTag: (...args: unknown[]) => revalidateTag(...args),
}));
const cacheCalls: Array<{ keys: string[]; options: { tags: string[]; revalidate: number } }> = [];

import { POST } from "@/app/api/site-config/revalidate/route";
import { loadSiteIntegrations, parseSiteIntegrations, SITE_INTEGRATIONS_REVALIDATE_SECONDS } from "./siteIntegrations";
import { ALL_SIGN_IN_WAYS, PDP_PROMISES_ALL_ON, SITE_INTEGRATIONS_OFF, siteIntegrationsTag } from "./siteIntegrations.types";
import { checkSiteRefresh, siteRefreshSignature } from "./siteRefreshSignature";

const full = {
  host: "uae.swissarabian.com",
  brandCode: "SWISS_ARABIAN",
  marketCode: "URD1",
  analytics: { gtmContainerId: "GTM-ABC1234", ga4MeasurementId: null },
  insiderTag: { accountId: "10015366", scriptHost: "swissarabianuatnew.api.useinsider.com" },
  metaPixel: { pixelId: "544920484695641" },
  tiktokPixel: { pixelId: "CM2ABC3C77U9K1234567" },
  snapchatPixel: { pixelId: "1a2b3c4d-1234-5678-9abc-1a2b3c4d5e6f" },
  paymentPromos: { tabby: { merchantCode: "SAUAE", publicKey: "pk_test_abc", minAmount: "10.00", maxAmount: "5000" }, tamara: null },
  paymentBadges: ["VISA", "APPLE_PAY", "CASH"],
  paymentBadgeNames: { VISA: "Visa", APPLE_PAY: "Apple Pay" },
  paymentBadgeGroups: { cards: ["VISA"], wallets: ["APPLE_PAY"], payLater: [], cashOnDelivery: true },
  googleMaps: { browserKey: "AIzaSyTestKeyForSpecs-123", mapId: null },
  signIn: { google: { clientId: "123-abc.apps.googleusercontent.com" }, apple: null },
  accountVerification: true,
  signInWays: { emailPassword: true, emailCode: false, phonePassword: false, phoneCode: false },
  onsiteMessages: true,
  firstPartyTracking: false,
  consentRequired: false,
  cookieBanner: { en: { title: "Cookies at our shop" }, ar: { body: "نص" } },
  pdpPromises: { dispatchCountdown: false, deliveryDays: true, freeDelivery: true, returns: false },
  pageDesigns: { contact: 2, "policy.refund": 2 },
  pageFonts: { heading: "BRAND", body: "READING" },
  fragranceFamilies: { "white-floral": { en: "White Floral", ar: "زهور بيضاء" } },
  whatsappMarketing: { wordingVersion: "2026-12-30", texts: { en: "News on WhatsApp, to {phone}.", ar: "أخبار على {phone}." } },
};

describe("parseSiteIntegrations (backend answer → what the page may load)", () => {
  it("keeps a well-formed answer, inside or outside the response envelope", () => {
    const { host: _h, brandCode: _b, ...expected } = full;
    expect(parseSiteIntegrations({ success: true, data: full })).toEqual(expected);
    expect(parseSiteIntegrations(full)).toEqual(expected);
  });

  it("UAE-G1230: an older backend without badge names or kinds: none (pages then show no guessed list)", () => {
    const { paymentBadgeNames: _n, paymentBadgeGroups: _g, ...older } = full;
    const parsed = parseSiteIntegrations(older);
    expect(parsed.paymentBadgeNames).toEqual({});
    expect(parsed.paymentBadgeGroups).toEqual({ cards: [], wallets: [], payLater: [], cashOnDelivery: false });
    expect(parsed.paymentBadges).toEqual(full.paymentBadges);
  });

  it("an older backend without the consent rule means consent required (fail-safe)", () => {
    const { consentRequired: _c, ...older } = full;
    expect(parseSiteIntegrations(older).consentRequired).toBe(true);
    expect(parseSiteIntegrations({ ...full, consentRequired: "no" }).consentRequired).toBe(true);
    expect(SITE_INTEGRATIONS_OFF.consentRequired).toBe(true);
  });

  it("cookie banner words: an older backend or a malformed answer means the usual words", () => {
    const { cookieBanner: _c, ...older } = full;
    expect(parseSiteIntegrations(older).cookieBanner).toEqual({});
    expect(parseSiteIntegrations({ ...full, cookieBanner: { en: { title: 5 } } }).cookieBanner).toEqual({});
    // Product-page promise lines: all shown when an older backend does not send them, or sends them malformed.
    const { pdpPromises: _p, ...noPromises } = full;
    expect(parseSiteIntegrations(noPromises).pdpPromises).toEqual(PDP_PROMISES_ALL_ON);
    expect(parseSiteIntegrations({ ...full, pdpPromises: { returns: "no" } }).pdpPromises).toEqual(PDP_PROMISES_ALL_ON);
    expect(SITE_INTEGRATIONS_OFF.pdpPromises).toEqual(PDP_PROMISES_ALL_ON);
    expect(SITE_INTEGRATIONS_OFF.cookieBanner).toEqual({});
  });

  it("WhatsApp marketing (ST-53): an older backend, or a sentence without the number, means not asked", () => {
    const { whatsappMarketing: _w, ...older } = full;
    expect(parseSiteIntegrations(older).whatsappMarketing).toBeNull();
    expect(
      parseSiteIntegrations({ ...full, whatsappMarketing: { wordingVersion: "1", texts: { en: "News on WhatsApp." } } }).whatsappMarketing,
    ).toBeNull();
    expect(SITE_INTEGRATIONS_OFF.whatsappMarketing).toBeNull();
  });

  it("page designs: an older backend or a malformed answer means Design 1 everywhere", () => {
    const { pageDesigns: _p, ...older } = full;
    expect(parseSiteIntegrations(older).pageDesigns).toEqual({});
    expect(parseSiteIntegrations({ ...full, pageDesigns: { "Bad Key": 2 } }).pageDesigns).toEqual({});
    expect(parseSiteIntegrations({ ...full, pageDesigns: { contact: "2" } }).pageDesigns).toEqual({});
    expect(SITE_INTEGRATIONS_OFF.pageDesigns).toEqual({});
  });

  it("scent families: an older backend or a malformed answer means none (the codes' words are shown)", () => {
    const { fragranceFamilies: _f, ...older } = full;
    expect(parseSiteIntegrations(older).fragranceFamilies).toEqual({});
    expect(parseSiteIntegrations({ ...full, fragranceFamilies: { "Bad Key": {} } }).fragranceFamilies).toEqual({});
  });

  it("drops each malformed integration on its own, never rendering a bad value into a tag", () => {
    const parsed = parseSiteIntegrations({
      ...full,
      insiderTag: { accountId: "1\"><script>", scriptHost: "evil.example.com" },
      analytics: { gtmContainerId: "GTM-</script>", ga4MeasurementId: null },
    });
    expect(parsed.insiderTag).toBeNull();
    expect(parsed.analytics).toBeNull();
    expect(parsed.googleMaps).toEqual(full.googleMaps);
    expect(parsed.paymentPromos.tabby).toEqual(full.paymentPromos.tabby);
    expect(parsed.signIn.google).toEqual(full.signIn.google);
  });

  it("drops a sign-in client id that is not an id (never rendered into the page)", () => {
    const parsed = parseSiteIntegrations({ ...full, signIn: { google: { clientId: "x\"><script>" }, apple: null } });
    expect(parsed.signIn).toEqual({ google: null, apple: null });
  });

  it("reads Tamara's promo with or without a widget key (backend sends only the merchant code today)", () => {
    const withoutKey = parseSiteIntegrations({ ...full, paymentPromos: { tabby: null, tamara: { merchantCode: "TMUAE" } } });
    expect(withoutKey.paymentPromos.tamara).toEqual({ merchantCode: "TMUAE", publicKey: null, minAmount: null, maxAmount: null });
    const withKey = parseSiteIntegrations({
      ...full,
      paymentPromos: { tabby: null, tamara: { merchantCode: null, publicKey: "tamara-public-key" } },
    });
    expect(withKey.paymentPromos.tamara).toEqual({
      merchantCode: null,
      publicKey: "tamara-public-key",
      minAmount: null,
      maxAmount: null,
    });
  });

  it("keeps the order amounts a method accepts; a malformed limit is no limit, never no method", () => {
    const tamara = { merchantCode: null, publicKey: null, minAmount: "100", maxAmount: "lots" };
    const parsed = parseSiteIntegrations({ ...full, paymentPromos: { tabby: null, tamara } });
    expect(parsed.paymentPromos.tamara).toEqual({ ...tamara, maxAmount: null });
  });

  it("takes customer email verification from the backend; anything but true is off", () => {
    expect(parseSiteIntegrations(full).accountVerification).toBe(true);
    expect(parseSiteIntegrations({ ...full, accountVerification: false }).accountVerification).toBe(false);
    expect(parseSiteIntegrations({ ...full, accountVerification: "true" }).accountVerification).toBe(false);
    const { accountVerification: _v, ...older } = full;
    expect(parseSiteIntegrations(older).accountVerification).toBe(false);
  });

  it("sign-in ways follow the backend; missing or malformed shows every way, as before", () => {
    expect(parseSiteIntegrations(full).signInWays).toEqual(full.signInWays);
    expect(parseSiteIntegrations({ ...full, signInWays: undefined }).signInWays).toEqual(ALL_SIGN_IN_WAYS);
    expect(parseSiteIntegrations({ ...full, signInWays: { emailPassword: false } }).signInWays).toEqual(ALL_SIGN_IN_WAYS);
  });

  it("is all off for nonsense", () => {
    expect(parseSiteIntegrations(null)).toEqual(SITE_INTEGRATIONS_OFF);
    expect(parseSiteIntegrations("x")).toEqual(SITE_INTEGRATIONS_OFF);
  });
});

describe("loadSiteIntegrations", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    cacheCalls.length = 0;
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("asks the backend for the address and caches it under the address's tag", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: full }), { status: 200 }));
    const settings = await loadSiteIntegrations("UAE.swissarabian.com");
    expect(settings.insiderTag?.accountId).toBe("10015366");
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/storefront\/site\/integrations$/);
    expect((init.headers as Record<string, string>)["x-storefront-host"]).toBe("uae.swissarabian.com");
    expect(cacheCalls[0].options).toEqual({
      revalidate: SITE_INTEGRATIONS_REVALIDATE_SECONDS,
      tags: [siteIntegrationsTag("uae.swissarabian.com")],
    });
  });

  it("asks for the page's market on an address that serves several, cached per market under the address's tag", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: full }), { status: 200 }));
    await loadSiteIntegrations("swissarabian.com", "KSA");
    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/storefront\/site\/integrations\?market=KSA$/);
    const call = cacheCalls[cacheCalls.length - 1];
    expect(call.keys).toEqual(["site-integrations", "v11", "swissarabian.com", "KSA"]);
    expect(call.options.tags).toEqual([siteIntegrationsTag("swissarabian.com")]);
  });

  it("is all off (not a default, not cached as off) when the backend is down", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 503 }));
    expect(await loadSiteIntegrations("uae.swissarabian.com")).toEqual(SITE_INTEGRATIONS_OFF);
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));
    expect(await loadSiteIntegrations("uae.swissarabian.com")).toEqual(SITE_INTEGRATIONS_OFF);
  });

  it("is all off for an unknown address or no address", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 404 }));
    expect(await loadSiteIntegrations("unknown.example.com")).toEqual(SITE_INTEGRATIONS_OFF);
    expect(await loadSiteIntegrations(null)).toEqual(SITE_INTEGRATIONS_OFF);
  });
});

describe("Refresh call from the backend (POST /api/site-config/revalidate)", () => {
  const SECRET = "s".repeat(40);
  const now = 1_800_000_000;
  const body = JSON.stringify({ hosts: ["UAE.swissarabian.com", "ksa.swissarabian.com"], reason: "x" });
  const signed = (ts = String(now), b = body, secret = SECRET) => ({
    secret: SECRET,
    timestamp: ts,
    signature: siteRefreshSignature(secret, ts, b),
    body: b,
    nowSeconds: now,
  });

  it("accepts a fresh call signed with the shared secret", () => {
    expect(checkSiteRefresh(signed())).toEqual({
      ok: true,
      hosts: ["uae.swissarabian.com", "ksa.swissarabian.com"],
      scope: "integrations",
    });
  });

  it("refuses a wrong secret, a tampered body, an old call and a missing secret", () => {
    expect(checkSiteRefresh(signed(String(now), body, "t".repeat(40)))).toMatchObject({ ok: false, status: 401 });
    expect(checkSiteRefresh({ ...signed(), body: body.replace("ksa", "kwt") })).toMatchObject({ ok: false, status: 401 });
    expect(checkSiteRefresh(signed(String(now - 301)))).toMatchObject({ ok: false, status: 401 });
    expect(checkSiteRefresh({ ...signed(), secret: undefined })).toMatchObject({ ok: false, status: 503 });
    expect(checkSiteRefresh({ ...signed(), signature: null })).toMatchObject({ ok: false, status: 401 });
  });

  it("refuses anything that is not a list of plain addresses", () => {
    const bad = JSON.stringify({ hosts: ["http://x.com/path"] });
    expect(checkSiteRefresh(signed(String(now), bad))).toMatchObject({ ok: false, status: 400 });
    const empty = JSON.stringify({ hosts: [] });
    expect(checkSiteRefresh(signed(String(now), empty))).toMatchObject({ ok: false, status: 400 });
  });

  it("expires exactly the named addresses' settings", async () => {
    vi.stubEnv("SITE_REVALIDATE_SECRET", SECRET);
    revalidateTag.mockClear();
    const ts = String(Math.floor(Date.now() / 1000));
    const res = await POST(
      new Request("http://localhost/api/site-config/revalidate", {
        method: "POST",
        headers: { "x-site-timestamp": ts, "x-site-signature": siteRefreshSignature(SECRET, ts, body) },
        body,
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ revalidated: 2 });
    expect(revalidateTag.mock.calls).toEqual([
      [siteIntegrationsTag("uae.swissarabian.com"), { expire: 0 }],
      [siteIntegrationsTag("ksa.swissarabian.com"), { expire: 0 }],
    ]);

    revalidateTag.mockClear();
    const refused = await POST(
      new Request("http://localhost/api/site-config/revalidate", { method: "POST", body }),
    );
    expect(refused.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });
});

describe("on-site messages and first-party tracking (settings phase 11)", () => {
  it("follow the backend per market and are off when missing or malformed (fail-closed)", () => {
    expect(parseSiteIntegrations({ ...full, firstPartyTracking: true })).toMatchObject({
      onsiteMessages: true,
      firstPartyTracking: true,
    });
    const { onsiteMessages: _o, firstPartyTracking: _t, ...older } = full;
    expect(parseSiteIntegrations(older)).toMatchObject({ onsiteMessages: false, firstPartyTracking: false });
    expect(parseSiteIntegrations({ ...full, firstPartyTracking: "true" }).firstPartyTracking).toBe(false);
    expect(SITE_INTEGRATIONS_OFF).toMatchObject({ onsiteMessages: false, firstPartyTracking: false });
  });
});
