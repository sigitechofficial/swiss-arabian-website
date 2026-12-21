import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";

vi.mock("@/lib/config/env", () => ({
  env: { apiBaseUrl: "http://api.test", tracking: { engagementSeconds: 10 } },
}));
vi.mock("@/lib/auth/token", () => ({ getAccessToken: () => null }));
vi.mock("@/lib/api/storefrontHost", () => ({ resolveStorefrontHost: async () => "sa.test" }));
vi.mock("@/lib/storefront/context", () => ({ storefrontContextQuery: () => "" }));

// web-vitals as the browser runs it: with no interaction, LCP, CLS and INP become final only when the
// page is hidden, from web-vitals' own "visibilitychange" listener, registered when the hook mounts:
// after the tracker's own listener (bound by the page view), so it runs second.
vi.mock("next/web-vitals", () => ({
  useReportWebVitals: (report: (m: { id: string; name: string; value: number; navigationType: string }) => void) => {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "hidden") return;
      report({ id: "v-lcp", name: "LCP", value: 2308.4, navigationType: "navigate" });
      report({ id: "v-cls", name: "CLS", value: 0.0213, navigationType: "navigate" });
      report({ id: "v-inp", name: "INP", value: 168, navigationType: "navigate" });
    });
  },
}));

import { WebVitalsTracker } from "./WebVitalsTracker";
import { resetConsentCacheForTests } from "@/lib/consent/consent";
import { resetWebVitalsForTests } from "@/lib/analytics/siteEvents";
import { resetTrackerForTests, setFirstPartyTracking, setTrackingConsent, track } from "@/lib/analytics/tracker";

describe("WebVitalsTracker end to end: a full page load, then the shopper leaves", () => {
  beforeEach(() => {
    resetTrackerForTests();
    resetWebVitalsForTests();
    localStorage.clear();
    sessionStorage.clear();
    resetConsentCacheForTests();
    setFirstPartyTracking(true);
    setTrackingConsent("granted");
    window.history.pushState({}, "", "/products/oud-mood");
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
  });

  it("LCP, CLS and INP leave the browser with keepalive, filed under the page that was loaded", async () => {
    // An unloading page starts its requests (keepalive) but never sees an answer.
    const fetchMock = vi.fn(() => new Promise<{ status: number }>(() => undefined));
    vi.stubGlobal("fetch", fetchMock);
    // The page view comes first (PlatformTracker), so the tracker's hidden flush is bound first.
    track("page_viewed");
    render(<WebVitalsTracker />);

    // The shopper navigates away (a full page load elsewhere): the page is hidden, then unloads.
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    const sent = (fetchMock.mock.calls as unknown as Array<[string, { keepalive: boolean; body: string }]>).map(([, init]) => init);
    const vitals = sent
      .flatMap((init) => (JSON.parse(init.body) as { events: Array<{ eventName: string; properties: Record<string, unknown> }> }).events)
      .filter((e) => e.eventName === "web_vital_recorded")
      .map((e) => [e.properties.metric, e.properties.value, e.properties.pageType, e.properties.pagePath]);
    expect(vitals).toEqual([
      ["LCP", 2308, "Product", "/products/oud-mood"],
      ["CLS", 0.0213, "Product", "/products/oud-mood"],
      ["INP", 168, "Product", "/products/oud-mood"],
    ]);
    expect(sent.every((init) => init.keepalive)).toBe(true);
  });
});
