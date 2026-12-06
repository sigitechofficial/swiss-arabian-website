import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import type { ConsentChoices } from "@/lib/consent/consent";

let consent: ConsentChoices | null = null;
vi.mock("@/lib/consent/useConsent", () => ({ useConsent: () => consent }));
vi.mock("next/script", () => ({ default: () => null }));

import { AnalyticsScripts } from "./AnalyticsScripts";

const ids = { gtmContainerId: "GTM-TEST", ga4MeasurementId: null } as never;

function consentUpdates(): unknown[][] {
  return (window.dataLayer ?? [])
    .map((entry) => Array.from(entry as ArrayLike<unknown>))
    .filter((args) => args[0] === "consent" && args[1] === "update");
}

afterEach(() => {
  delete window.dataLayer;
  consent = null;
});

describe("AnalyticsScripts consent updates (UAE-G365)", () => {
  it("tells tags already loaded that analytics was withdrawn", () => {
    consent = { analytics: true, marketing: true };
    const view = render(<AnalyticsScripts ids={ids} />);
    window.dataLayer = [];
    consent = { analytics: false, marketing: false };
    view.rerender(<AnalyticsScripts ids={ids} />);
    expect(consentUpdates().at(-1)?.[2]).toEqual({
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
  });

  it("sends nothing before the stored choice is known", () => {
    window.dataLayer = [];
    render(<AnalyticsScripts ids={ids} />);
    expect(consentUpdates()).toHaveLength(0);
  });
});
