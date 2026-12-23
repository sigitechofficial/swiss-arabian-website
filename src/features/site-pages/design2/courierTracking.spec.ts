import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/seo/serverMarket", () => ({ loadServerMarkets: vi.fn() }));

import { loadServerMarkets } from "@/lib/seo/serverMarket";
import { marketTrackingCouriers } from "./courierTracking";

describe("Track with courier", () => {
  it("offers only the market's couriers that have a tracking address", async () => {
    vi.mocked(loadServerMarkets).mockResolvedValue({
      markets: [
        {
          zoneCode: "URD1",
          delivery: {
            couriers: [
              { partnerCode: "iq", name: "IQ Fulfillment", websiteUrl: null, trackingUrlTemplate: "https://track.example/?n={trackingNumber}" },
              { partnerCode: "smoke", name: "Smoke", websiteUrl: null, trackingUrlTemplate: null },
            ],
          },
        },
      ],
    } as never);
    expect(await marketTrackingCouriers("URD1")).toEqual([
      { partnerCode: "iq", name: "IQ Fulfillment", trackingUrlTemplate: "https://track.example/?n={trackingNumber}" },
    ]);
    expect(await marketTrackingCouriers("OTHER")).toEqual([]);
  });
});
