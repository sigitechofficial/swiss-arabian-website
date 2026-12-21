import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";

vi.mock("@/lib/config/env", () => ({
  env: { apiBaseUrl: "http://api.test", tracking: { engagementSeconds: 10 } },
}));
vi.mock("@/lib/auth/token", () => ({ getAccessToken: () => null }));
vi.mock("@/lib/api/storefrontHost", () => ({ resolveStorefrontHost: async () => "sa.test" }));
vi.mock("@/lib/storefront/context", () => ({ storefrontContextQuery: () => "" }));

// web-vitals' attribution build as the browser runs it: FCP and TTFB arrive while the page loads;
// with no interaction, LCP, CLS and INP become final only when the page is hidden, from web-vitals'
// own "visibilitychange" listener, registered when the tracker mounts: after the tracker's own
// listener (bound by the page view), so it runs second.
type Report = (m: Record<string, unknown>) => void;
const listeners: Record<string, Report> = {};
vi.mock("web-vitals/attribution", () => {
  const on = (name: string) => (report: Report) => {
    listeners[name] = report;
    if (name === "TTFB") report({ id: "v-ttfb", name: "TTFB", value: 412.6, navigationType: "navigate", attribution: {} });
    if (name === "FCP") report({ id: "v-fcp", name: "FCP", value: 1210.2, navigationType: "navigate", attribution: {} });
    if (name === "LCP" || name === "CLS" || name === "INP") {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState !== "hidden") return;
        if (name === "LCP")
          report({ id: "v-lcp", name: "LCP", value: 2308.4, navigationType: "navigate", attribution: { target: "main>div.hero>img.object-cover" } });
        if (name === "CLS")
          report({ id: "v-cls", name: "CLS", value: 0.0213, navigationType: "navigate", attribution: { largestShiftTarget: "#product-reviews" } });
        if (name === "INP")
          report({ id: "v-inp", name: "INP", value: 168, navigationType: "navigate", attribution: { interactionTarget: "button.add-to-bag" } });
      });
    }
  };
  return { onLCP: on("LCP"), onCLS: on("CLS"), onINP: on("INP"), onFCP: on("FCP"), onTTFB: on("TTFB") };
});

import { resetWebVitalsTrackerForTests, WebVitalsTracker } from "./WebVitalsTracker";
import { resetConsentCacheForTests } from "@/lib/consent/consent";
import { resetWebVitalsForTests } from "@/lib/analytics/siteEvents";
import { resetTrackerForTests, setFirstPartyTracking, setTrackingConsent, track } from "@/lib/analytics/tracker";

describe("WebVitalsTracker end to end: a full page load, then the shopper leaves", () => {
  beforeEach(() => {
    resetTrackerForTests();
    resetWebVitalsForTests();
    resetWebVitalsTrackerForTests();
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

  it("every vital leaves the browser with keepalive, with its element, filed under the page that was loaded", async () => {
    // An unloading page starts its requests (keepalive) but never sees an answer.
    const fetchMock = vi.fn(() => new Promise<{ status: number }>(() => undefined));
    vi.stubGlobal("fetch", fetchMock);
    // The page view comes first (PlatformTracker), so the tracker's hidden flush is bound first.
    track("page_viewed");
    render(<WebVitalsTracker />);
    // A remount (a layout re-render) does not observe the page twice.
    render(<WebVitalsTracker />);

    // The shopper navigates away (a full page load elsewhere): the page is hidden, then unloads.
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    const sent = (fetchMock.mock.calls as unknown as Array<[string, { keepalive: boolean; body: string }]>).map(([, init]) => init);
    const vitals = sent
      .flatMap((init) => (JSON.parse(init.body) as { events: Array<{ eventName: string; properties: Record<string, unknown> }> }).events)
      .filter((e) => e.eventName === "web_vital_recorded")
      .map((e) => [e.properties.metric, e.properties.value, e.properties.target ?? null, e.properties.pageType, e.properties.pagePath]);
    expect(vitals).toEqual([
      // In the order web-vitals reports them: FCP and TTFB while loading, the rest when the page is hidden.
      ["FCP", 1210, null, "Product", "/products/oud-mood"],
      ["TTFB", 413, null, "Product", "/products/oud-mood"],
      ["LCP", 2308, "main>div.hero>img.object-cover", "Product", "/products/oud-mood"],
      ["INP", 168, "button.add-to-bag", "Product", "/products/oud-mood"],
      ["CLS", 0.0213, "#product-reviews", "Product", "/products/oud-mood"],
    ]);
    expect(sent.every((init) => init.keepalive)).toBe(true);
  });
});
