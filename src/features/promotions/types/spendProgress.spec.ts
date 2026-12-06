import { describe, expect, it } from "vitest";
import { readOfferSpendProgress } from "./spendProgress";

describe("readOfferSpendProgress (UAE-G448)", () => {
  it("reads the server's rows in the market currency, KWD with three decimals", () => {
    expect(
      readOfferSpendProgress({
        currencyCode: "KWD",
        offers: [
          { campaignCode: "GIFT", state: "IN_PROGRESS", currencyCode: "kwd", threshold: "30.000", spent: "12.500", remaining: "17.500", productCounts: true },
        ],
      }),
    ).toEqual([
      { campaignCode: "GIFT", state: "IN_PROGRESS", currencyCode: "KWD", threshold: 30, spent: 12.5, remaining: 17.5, productCounts: true },
    ]);
  });

  it("leaves out a row with an unknown state or no goal", () => {
    expect(
      readOfferSpendProgress({
        offers: [
          { campaignCode: "A", state: "MAYBE", currencyCode: "AED", threshold: "1", spent: "0", remaining: "1" },
          { campaignCode: "B", state: "UNLOCKED", currencyCode: "AED", threshold: "0", spent: "0", remaining: "0" },
        ],
      }),
    ).toEqual([]);
  });
});
