import { describe, expect, it } from "vitest";
import {
  readMarketDelivery,
  readMarketMerchSettings,
  readPriceEditTiers,
} from "./marketMerchSettings";

describe("readPriceEditTiers", () => {
  it("keeps no list of its own: none sent or none usable means no price pages (UAE-G462)", () => {
    // The backend sends the market's list (its own default included); a second copy here drifted.
    expect(readPriceEditTiers(undefined)).toEqual([]);
    expect(readPriceEditTiers([])).toEqual([]);
    expect(readPriceEditTiers(["x", -1, 0])).toEqual([]);
  });

  it("sorts, de-duplicates and accepts numeric strings", () => {
    expect(readPriceEditTiers([149, "49", 99, 49])).toEqual([49, 99, 149]);
  });
});

describe("readMarketDelivery", () => {
  it("is null without a delivery object", () => {
    expect(readMarketDelivery(null)).toBeNull();
  });

  it("reads promises and cash on delivery", () => {
    const delivery = readMarketDelivery({
      currencyCode: "AED",
      freeDeliveryThreshold: "100.00",
      standard: { methodCode: "STD", methodType: "STANDARD", displayName: "Standard", fee: "15", estimatedMinDays: 1, estimatedMaxDays: "3" },
      express: null,
      cashOnDelivery: { available: true, minOrderAmount: null, maxOrderAmount: "2000", fee: null },
    });
    expect(delivery?.freeDeliveryThreshold).toBe("100.00");
    expect(delivery?.standard?.estimatedMaxDays).toBe(3);
    expect(delivery?.express).toBeNull();
    expect(delivery?.cashOnDelivery).toEqual({ available: true, minOrderAmount: null, maxOrderAmount: "2000", fee: null });
  });
});

describe("readMarketMerchSettings", () => {
  it("reads a market row", () => {
    expect(readMarketMerchSettings({ priceEditTiers: [30, 60], maxQuantityPerLine: 9 })).toEqual({
      priceEditTiers: [30, 60],
      maxQuantityPerLine: 9,
      delivery: null,
    });
  });

  it("reads the market's per-line limit: a whole number of at least 1, else none (UAE-G461)", () => {
    expect(readMarketMerchSettings({ maxQuantityPerLine: 3 }).maxQuantityPerLine).toBe(3);
    expect(readMarketMerchSettings({ maxQuantityPerLine: null }).maxQuantityPerLine).toBeNull();
    expect(readMarketMerchSettings({ maxQuantityPerLine: 0 }).maxQuantityPerLine).toBeNull();
    expect(readMarketMerchSettings({ maxQuantityPerLine: 2.5 }).maxQuantityPerLine).toBeNull();
  });
});
