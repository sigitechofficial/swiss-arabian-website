import { describe, expect, it } from "vitest";
import type { MarketDelivery } from "@/features/markets/utils/marketMerchSettings";
import { deliveryPerks } from "./deliveryPerks";

describe("deliveryPerks: pay on delivery", () => {
  const market = { standard: null, cashOnDelivery: { available: true } } as MarketDelivery;
  const kinds = (codAllowed?: boolean) => deliveryPerks(null, market, null, codAllowed).map((perk) => perk.kind);

  it("is promised where the market offers it, unless the product cannot be paid that way", () => {
    expect(kinds()).toEqual(["cod"]);
    expect(kinds(false)).toEqual([]);
  });
});
