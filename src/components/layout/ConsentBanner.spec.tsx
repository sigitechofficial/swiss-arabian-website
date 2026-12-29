import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

let pathname = "/";
let trackingEnabled = true;
let insiderEnabled = true;
let cookieBanner: Record<string, { title?: string; body?: string }> = {};

vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
// What the address loads comes from the switchboard (ADR-005 phase E; first-party tracking and
// on-site messages since settings phase 11): no Google tags here, our tracker and Insider's tag on
// or off per test, on-site messages off.
vi.mock("@/lib/site/SiteIntegrationsProvider", () => ({
  useSiteIntegrations: () => ({
    analytics: null,
    insiderTag: insiderEnabled ? { accountId: "acc", scriptHost: "x" } : null,
    firstPartyTracking: trackingEnabled,
    onsiteMessages: false,
    cookieBanner,
  }),
}));

// The market's published policy pages (UAE-G457).
let privacyPath: string | undefined = "/pages/privacy-policy";
vi.mock("@/features/site-pages/hooks/usePolicyLinks", () => ({
  usePolicyLinks: () => (privacyPath ? { PRIVACY: privacyPath } : {}),
}));

import { ConsentBanner } from "./ConsentBanner";
import { CookieSettingsLink } from "./CookieSettingsLink";
import { getTrackingConsent, trackingMode } from "@/lib/analytics/tracker";
import { getConsent, getConsentDecision, resetConsentCacheForTests, setConsent } from "@/lib/consent/consent";
import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import { loadMessages } from "@/lib/i18n/messages";

describe("ConsentBanner", () => {
  beforeEach(() => {
    pathname = "/";
    trackingEnabled = true;
    insiderEnabled = true;
    cookieBanner = {};
    privacyPath = "/pages/privacy-policy";
    window.localStorage.clear();
    resetConsentCacheForTests();
  });

  it("links the market's own privacy policy, and none when the market publishes none (UAE-G457)", () => {
    privacyPath = "/policies/privacy-policy";
    const { unmount } = render(<ConsentBanner />);
    expect(screen.getByRole("link", { name: "Privacy policy" }).getAttribute("href")).toContain(
      "/policies/privacy-policy",
    );
    unmount();
    privacyPath = undefined;
    render(<ConsentBanner />);
    expect(screen.queryByRole("link", { name: "Privacy policy" })).toBeNull();
  });

  it("shows the brand's own words, only where it wrote some, and the same choices (ST-18)", () => {
    cookieBanner = { en: { title: "Cookies at our shop" }, fr: { title: "Vos cookies", body: "Texte" } };
    render(<ConsentBanner />);
    expect(screen.getByRole("region", { name: "Cookies at our shop" }).textContent).toContain("We use cookies and similar tools");
    for (const name of ["Accept all", "Reject all", "Manage choices"]) expect(screen.getByRole("button", { name })).toBeTruthy();
  });

  it("asks when something optional is on and nobody has chosen", () => {
    render(<ConsentBanner />);
    expect(screen.getByRole("region", { name: "Your privacy" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Accept all" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reject all" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Manage choices" })[0]!).toBeTruthy();
  });

  it("sits above the on-site banner and popup", () => {
    render(<ConsentBanner />);
    expect(screen.getByRole("region").className).toContain("z-[230]");
  });

  it("Accept all allows every category in use and goes away", async () => {
    const user = userEvent.setup();
    render(<ConsentBanner />);
    await user.click(screen.getByRole("button", { name: "Accept all" }));
    expect(getConsent()).toEqual({ analytics: true, marketing: true });
    expect(getTrackingConsent()).toBe("GRANTED");
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("Reject all refuses everything and goes away", async () => {
    const user = userEvent.setup();
    render(<ConsentBanner />);
    await user.click(screen.getByRole("button", { name: "Reject all" }));
    expect(getConsent()).toEqual({ analytics: false, marketing: false });
    expect(getTrackingConsent()).toBe("DENIED");
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("Manage choices saves one category on and one off", async () => {
    const user = userEvent.setup();
    render(<ConsentBanner />);
    await user.click(screen.getAllByRole("button", { name: "Manage choices" })[0]!);
    expect(screen.getByText("Always on")).toBeTruthy();
    const analytics = screen.getByRole("switch", { name: "Analytics" });
    const marketing = screen.getByRole("switch", { name: "Marketing" });
    expect((analytics as HTMLInputElement).checked).toBe(false);
    expect((marketing as HTMLInputElement).checked).toBe(false);
    await user.click(analytics);
    await user.click(screen.getByRole("button", { name: "Save choices" }));
    expect(getConsent()).toEqual({ analytics: true, marketing: false });
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("only offers the categories this site uses", async () => {
    insiderEnabled = false;
    const user = userEvent.setup();
    render(<ConsentBanner />);
    await user.click(screen.getAllByRole("button", { name: "Manage choices" })[0]!);
    expect(screen.getByRole("switch", { name: "Analytics" })).toBeTruthy();
    expect(screen.queryByRole("switch", { name: "Marketing" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Accept all" }));
    expect(getConsent()).toEqual({ analytics: true, marketing: false });
  });

  it("does not show once a choice exists", () => {
    setConsent({ analytics: false, marketing: false }, ["analytics", "marketing"]);
    render(<ConsentBanner />);
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("Reject all is remembered for every category it showed", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ConsentBanner />);
    await user.click(screen.getByRole("button", { name: "Reject all" }));
    unmount();
    render(<ConsentBanner />);
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("asks again when marketing is switched on after the shopper chose, keeping analytics", async () => {
    // The shopper answers while only analytics runs here: "Accept all" covers analytics only.
    insiderEnabled = false;
    const user = userEvent.setup();
    const first = render(<ConsentBanner />);
    await user.click(screen.getByRole("button", { name: "Accept all" }));
    expect(getConsent()).toEqual({ analytics: true, marketing: false });
    first.unmount();

    // Insider is then switched on for the market: they were never asked about marketing.
    insiderEnabled = true;
    render(<ConsentBanner />);
    expect(screen.getByRole("region")).toBeTruthy();
    expect(getConsent()).toEqual({ analytics: true, marketing: false });
    await user.click(screen.getAllByRole("button", { name: "Manage choices" })[0]!);
    expect((screen.getByRole("switch", { name: "Analytics" }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole("switch", { name: "Marketing" }) as HTMLInputElement).checked).toBe(false);
    await user.click(screen.getByRole("button", { name: "Accept all" }));
    expect(getConsent()).toEqual({ analytics: true, marketing: true });
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("Accept all with only marketing shown leaves analytics unanswered, not refused", async () => {
    // First-party tracking off for the market: the banner shows marketing only.
    trackingEnabled = false;
    const user = userEvent.setup();
    const first = render(<ConsentBanner />);
    expect(screen.queryByRole("switch", { name: "Analytics" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Accept all" }));
    const stored = JSON.parse(window.localStorage.getItem("sa_cookie_consent") ?? "{}");
    expect(stored).toMatchObject({ marketing: true, asked: ["marketing"] });
    expect(stored).not.toHaveProperty("analytics");
    // Before the shopper answers about analytics, the tracker runs as with no choice (anonymous).
    expect(getTrackingConsent()).toBe("UNKNOWN");
    first.unmount();

    // Tracking is switched on later: analytics is asked, and the answer is kept with marketing's.
    // Until the shopper answers, the tracker records anonymously (never as refused).
    trackingEnabled = true;
    render(<ConsentBanner />);
    expect(screen.getByRole("region")).toBeTruthy();
    expect(trackingMode()).toBe("ANONYMOUS");
    await user.click(screen.getByRole("button", { name: "Accept all" }));
    expect(getConsent()).toEqual({ analytics: true, marketing: true });
    expect(getTrackingConsent()).toBe("GRANTED");
  });

  it("Reject all with only marketing shown refuses marketing only", async () => {
    trackingEnabled = false;
    const user = userEvent.setup();
    render(<ConsentBanner />);
    await user.click(screen.getByRole("button", { name: "Reject all" }));
    expect(getConsentDecision("marketing")).toBe(false);
    expect(getConsentDecision("analytics")).toBeNull();
    expect(getTrackingConsent()).toBe("UNKNOWN");
  });

  it("a refusal stored for a category never shown (saved before 2026-12-20) counts as unanswered", () => {
    // What "Accept all" wrote while tracking was off (seen on dev, 2026-12-20).
    window.localStorage.setItem(
      "sa_cookie_consent",
      JSON.stringify({ analytics: false, marketing: true, version: 1, decidedAt: "2026-12-20T15:00:00.000Z", asked: ["marketing"] }),
    );
    expect(getConsentDecision("analytics")).toBeNull();
    expect(getTrackingConsent()).toBe("UNKNOWN");
    render(<ConsentBanner />);
    expect(screen.getByRole("region")).toBeTruthy();
  });

  it("asks once more about refusals in an answer saved before the asked list existed", () => {
    window.localStorage.setItem(
      "sa_cookie_consent",
      JSON.stringify({ analytics: true, marketing: false, version: 1, decidedAt: "2026-11-30T20:00:29.793Z" }),
    );
    render(<ConsentBanner />);
    expect(screen.getByRole("region")).toBeTruthy();
    // Nothing allowed before is taken away while the shopper decides.
    expect(getConsent()).toEqual({ analytics: true, marketing: false });
  });

  it("does not ask again when an older answer allowed everything", () => {
    window.localStorage.setItem(
      "sa_cookie_consent",
      JSON.stringify({ analytics: true, marketing: true, version: 1, decidedAt: "2026-11-30T20:00:29.793Z" }),
    );
    render(<ConsentBanner />);
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("asks again when only the old measurement-only answer exists", () => {
    window.localStorage.setItem("sa_tracking_consent", "granted");
    render(<ConsentBanner />);
    expect(screen.getByRole("region")).toBeTruthy();
  });

  it("does not show when nothing optional is switched on", () => {
    trackingEnabled = false;
    insiderEnabled = false;
    render(<ConsentBanner />);
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("the footer's Cookie settings reopens the choices with the saved answer", async () => {
    setConsent({ analytics: true, marketing: false }, ["analytics", "marketing"]);
    const user = userEvent.setup();
    render(
      <>
        <ConsentBanner />
        <CookieSettingsLink />
      </>,
    );
    expect(screen.queryByRole("region")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Cookie settings" }));
    expect((screen.getByRole("switch", { name: "Analytics" }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole("switch", { name: "Marketing" }) as HTMLInputElement).checked).toBe(false);
  });

  it("reloads the page when a category that ran is turned off", async () => {
    setConsent({ analytics: true, marketing: true });
    const reload = vi.fn();
    const original = window.location;
    Object.defineProperty(window, "location", { value: { ...original, reload }, configurable: true });
    const user = userEvent.setup();
    render(
      <>
        <ConsentBanner />
        <CookieSettingsLink />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Cookie settings" }));
    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Reject all" }));
    });
    expect(reload).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem("sa_visitor_id")).toBeNull();
    Object.defineProperty(window, "location", { value: original, configurable: true });
  });

  // The [locale] layout renders the banner inside the page's language provider.
  it("speaks Arabic on Arabic pages and links to the brand's privacy policy in that language", async () => {
    pathname = "/ar/products";
    render(
      <ShopLocaleProvider locale="ar" messages={await loadMessages("ar")}>
        <ConsentBanner />
      </ShopLocaleProvider>,
    );
    expect(screen.getByRole("button", { name: "قبول الكل" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "رفض الكل" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "إدارة الخيارات" })[0]!).toBeTruthy();
    expect(screen.getByRole("link", { name: "سياسة الخصوصية" }).getAttribute("href")).toBe("/ar/pages/privacy-policy");
  });
});
