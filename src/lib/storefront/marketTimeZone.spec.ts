import { describe, expect, it } from "vitest";
import { marketTimeZone, NO_MARKET_TIME_ZONE } from "./marketTimeZone";

describe("marketTimeZone", () => {
  it("uses the time zone saved on the market", () => {
    expect(marketTimeZone("Asia/Kuwait")).toBe("Asia/Kuwait");
    expect(marketTimeZone(" Asia/Qatar ")).toBe("Asia/Qatar");
    // A Global market keeps the clock it was given, whatever its country.
    expect(marketTimeZone("Asia/Dubai")).toBe("Asia/Dubai");
  });

  it("is UTC, never another market's clock, when none (or no valid one) is saved", () => {
    expect(marketTimeZone(null)).toBe(NO_MARKET_TIME_ZONE);
    expect(marketTimeZone(undefined)).toBe("UTC");
    expect(marketTimeZone("Not/AZone")).toBe("UTC");
  });
});
