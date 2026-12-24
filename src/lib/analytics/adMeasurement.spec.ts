// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetConsentCacheForTests, setConsent } from "@/lib/consent/consent";
import { AD_CLICKS_KEY, adMeasurement, keepAdClicks, noteAdClicks, resetAdClicksForTests } from "./adMeasurement";
import { configureMetaPixel, resetMetaPixelForTests } from "./metaPixel";
import { configureSnapPixel, resetSnapPixelForTests } from "./snapPixel";
import { configureTiktokPixel, resetTiktokPixelForTests } from "./tiktokPixel";

const DAY = 24 * 60 * 60 * 1000;
const cookie = (value: string) => {
  document.cookie = `${value}; path=/`;
};
const dropCookies = () => {
  for (const name of ["_fbp", "_ttp", "ttclid", "_scid"]) document.cookie = `${name}=; Max-Age=0; path=/`;
};

beforeEach(() => {
  localStorage.clear();
  resetConsentCacheForTests();
  resetAdClicksForTests();
  resetMetaPixelForTests();
  resetTiktokPixelForTests();
  resetSnapPixelForTests();
  dropCookies();
  window.history.replaceState(null, "", "/en/checkout?step=pay");
});

afterEach(() => {
  vi.useRealTimers();
  dropCookies();
  window.history.replaceState(null, "", "/");
});

function market(pixels: { meta?: boolean; tiktok?: boolean; snap?: boolean }) {
  configureMetaPixel(pixels.meta ? "1234567890" : null);
  configureTiktokPixel(pixels.tiktok ? "CTESTPIXEL00000001" : null);
  configureSnapPixel(pixels.snap ? "00000000-0000-4000-8000-000000000000" : null);
}

describe("what goes with an order", () => {
  it("is nothing without marketing consent or without an ad pixel on the market", () => {
    setConsent({ marketing: false });
    market({ meta: true, tiktok: true, snap: true });
    expect(adMeasurement()).toBeUndefined();

    setConsent({ marketing: true });
    market({});
    expect(adMeasurement()).toBeUndefined();
  });

  it("is Meta's cookies and the page address without its query, for a Meta market", () => {
    setConsent({ marketing: true });
    market({ meta: true });
    cookie("_fbp=fb.1.1596403881668.1116446470");
    cookie("_ttp=ttp-1");
    noteAdClicks("?ttclid=click-1&ScCid=snap-click");

    expect(adMeasurement()).toStrictEqual({
      marketingConsent: true,
      fbp: "fb.1.1596403881668.1116446470",
      fbc: undefined,
      sourceUrl: `${window.location.origin}/en/checkout`,
    });
  });

  it("adds TikTok's and Snapchat's ids for their markets, with the clicks of this visit", () => {
    setConsent({ marketing: true });
    market({ tiktok: true, snap: true });
    cookie("_ttp=ttp-1");
    cookie("ttclid=from-tiktok-cookie");
    cookie("_scid=scid-1");
    expect(adMeasurement()).toMatchObject({ ttclid: "from-tiktok-cookie", sccid: undefined });

    noteAdClicks("?TTCLID=E.C.P.v3f&ScCid=snap-click");

    expect(adMeasurement()).toMatchObject({
      ttp: "ttp-1",
      ttclid: "E.C.P.v3f",
      scid: "scid-1",
      sccid: "snap-click",
    });
  });
});

describe("ad clicks", () => {
  it("are stored only with marketing consent, and only for the market's pixels", () => {
    setConsent({ marketing: false });
    noteAdClicks("?ttclid=click-1&ScCid=snap-click");
    keepAdClicks({ ttclid: true, sccid: true });
    expect(localStorage.getItem(AD_CLICKS_KEY)).toBeNull();

    // Accepted later in the same visit, after the address has changed.
    setConsent({ marketing: true });
    keepAdClicks({ ttclid: true, sccid: false });
    expect(Object.keys(JSON.parse(localStorage.getItem(AD_CLICKS_KEY) ?? "{}"))).toEqual(["ttclid"]);
  });

  it("are used on a later visit for 28 days, then not", () => {
    vi.useFakeTimers({ now: new Date("2027-01-01T00:00:00Z") });
    setConsent({ marketing: true });
    market({ snap: true });
    noteAdClicks("?ScCid=snap-click");
    keepAdClicks({ ttclid: false, sccid: true });
    resetAdClicksForTests();

    vi.setSystemTime(Date.now() + 27 * DAY);
    expect(adMeasurement()?.sccid).toBe("snap-click");

    vi.setSystemTime(Date.now() + 2 * DAY);
    expect(adMeasurement()?.sccid).toBeUndefined();
  });

  it("removes them when marketing cookies are refused", () => {
    setConsent({ marketing: true });
    noteAdClicks("?ttclid=click-1");
    keepAdClicks({ ttclid: true, sccid: true });
    cookie("ttclid=click-1");

    setConsent({ marketing: false });

    expect(localStorage.getItem(AD_CLICKS_KEY)).toBeNull();
    expect(document.cookie).not.toContain("ttclid=");
  });
});
