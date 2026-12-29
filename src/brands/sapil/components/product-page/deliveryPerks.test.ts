import { describe, expect, it, vi } from "vitest";
import type { MarketDelivery } from "@/features/markets/utils/marketMerchSettings";
import { deliveryPerks } from "./deliveryPerks";

describe("deliveryPerks: delivery days", () => {
  it("the product's own days as they are; the market's days wait for closed days (ST-16)", () => {
    const market = {
      standard: { estimatedMinDays: 1, estimatedMaxDays: 3 },
      closedDays: { weekdays: [], dates: [{ from: "2026-01-01", to: "2026-01-02" }], timeZone: "UTC" },
      cashOnDelivery: { available: false },
    } as unknown as MarketDelivery;
    vi.setSystemTime(new Date("2026-01-01T09:00:00Z"));
    expect(deliveryPerks(null, market)).toEqual([{ kind: "days", min: 3, max: 5 }]);
    expect(deliveryPerks({ estimatedMinDays: 4, estimatedMaxDays: 6 } as never, market)).toEqual([{ kind: "days", min: 4, max: 6 }]);
    vi.useRealTimers();
  });
});

describe("deliveryPerks: pay on delivery", () => {
  const market = { standard: null, cashOnDelivery: { available: true } } as MarketDelivery;
  const kinds = (codAllowed?: boolean) => deliveryPerks(null, market, null, codAllowed).map((perk) => perk.kind);

  it("is promised where the market offers it, unless the product cannot be paid that way", () => {
    expect(kinds()).toEqual(["cod"]);
    expect(kinds(false)).toEqual([]);
  });
});
