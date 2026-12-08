import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";

vi.mock("next/navigation", () => ({ usePathname: () => "/en/account" }));
vi.mock("@/lib/site/SiteIntegrationsProvider", () => ({
  useSiteIntegrations: () => ({ insiderTag: { scriptHost: "insider.test", accountId: "1" } }),
}));

import { resetConsentCacheForTests, setConsent } from "@/lib/consent/consent";
import { resetInsiderConsentStateForTests, resetInsiderRouteFlushForTests } from "@/lib/insider";
import { InsiderScripts } from "./InsiderScripts";

type Row = { type?: string; value?: Record<string, unknown> };

/** The rows pushed onto Insider's live queue after `from`. */
function rowsAfter(from: number): Row[] {
  return (window.InsiderQueue ?? []).slice(from) as Row[];
}

describe("InsiderScripts: marketing withdrawn after Insider ran (UAE-G597)", () => {
  beforeEach(() => {
    localStorage.clear();
    resetConsentCacheForTests();
    resetInsiderRouteFlushForTests();
    resetInsiderConsentStateForTests();
    // The head script ran with stored consent: Insider is on, booted and initialised.
    window.__SA_INSIDER_ON__ = true;
    window.__saInsiderBooted = true;
    window.InsiderQueue = [];
    window.Insider = { initialized: true };
    setConsent({ analytics: false, marketing: true });
    localStorage.setItem("sa_insider_uuid", "visitor-1");
  });

  afterEach(() => {
    delete window.__SA_INSIDER_ON__;
    delete window.__saInsiderBooted;
    delete window.Insider;
  });

  it("tells Insider at the moment of the choice: gdpr_optin false, then init", () => {
    render(<InsiderScripts />);
    const from = window.InsiderQueue!.length;

    // The cookie banner saves the refusal and reloads straight away: no re-render happens first.
    act(() => {
      setConsent({ analytics: false, marketing: false });
    });

    expect(rowsAfter(from)).toEqual([
      { type: "user", value: { uuid: "visitor-1", gdpr_optin: false } },
      { type: "init" },
    ]);
    // The stored id is gone (the banner removes marketing storage), but Insider was told whose.
    expect(localStorage.getItem("sa_insider_uuid")).toBeNull();
  });

  it("sends the opt-out once, and nothing for a later unrelated change", () => {
    render(<InsiderScripts />);
    act(() => {
      setConsent({ analytics: false, marketing: false });
    });
    const from = window.InsiderQueue!.length;
    act(() => {
      setConsent({ analytics: true, marketing: false });
    });
    expect(rowsAfter(from)).toEqual([]);
  });

  it("sends nothing when Insider never started on the page", () => {
    window.__saInsiderBooted = false;
    localStorage.clear();
    resetConsentCacheForTests();
    setConsent({ analytics: false, marketing: false });
    window.InsiderQueue = [];
    render(<InsiderScripts />);
    act(() => {
      setConsent({ analytics: true, marketing: false });
    });
    expect(rowsAfter(0)).toEqual([]);
  });
});
