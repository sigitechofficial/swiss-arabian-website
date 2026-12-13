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

describe("bagState (the bag without the product on the page)", () => {
  it("is read when the server sends a known state, left out otherwise", () => {
    const base = { campaignCode: "G", state: "UNLOCKED", currencyCode: "AED", threshold: "250.00", spent: "250.00", remaining: "0.00", productCounts: true };
    expect(readOfferSpendProgress({ offers: [{ ...base, bagState: "IN_PROGRESS" }] })[0].bagState).toBe("IN_PROGRESS");
    expect(readOfferSpendProgress({ offers: [{ ...base, bagState: "WHATEVER" }] })[0]).not.toHaveProperty("bagState");
    expect(readOfferSpendProgress({ offers: [base] })[0]).not.toHaveProperty("bagState");
  });
});

describe("bagSpent (what the bag alone counts toward the goal, B13-10)", () => {
  const base = {
    campaignCode: "GIFT250",
    state: "UNLOCKED",
    currencyCode: "AED",
    threshold: "250.00",
    spent: "250.00",
    remaining: "0.00",
    productCounts: true,
  };
  it("is read when the server sends it, and left out otherwise", () => {
    expect(readOfferSpendProgress({ offers: [{ ...base, bagSpent: "240.00" }] })[0].bagSpent).toBe(240);
    expect(readOfferSpendProgress({ offers: [base] })[0]).not.toHaveProperty("bagSpent");
  });
});
