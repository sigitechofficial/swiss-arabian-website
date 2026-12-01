import { describe, expect, it } from "vitest";
import { readPriceCurrency, readSellingMoney, readSellingPrice } from "./priceSummary";

describe("readSellingMoney — the price in its market's currency", () => {
  it("keeps the summary's own currency (Kuwait reads KWD)", () => {
    expect(readSellingMoney({ price: "10.120", currencyCode: "kwd", hasValidPrice: true }, "AED")).toEqual({
      price: 10.12,
      currency: "KWD",
    });
  });

  it("uses the market's currency when the summary names none (Qatar)", () => {
    expect(readSellingMoney({ price: "95", hasValidPrice: true }, "QAR")).toEqual({ price: 95, currency: "QAR" });
  });

  it("has no price when no currency is known, never one in AED", () => {
    expect(readSellingMoney({ price: "95", hasValidPrice: true })).toEqual({ price: null, currency: null });
    expect(readSellingMoney({ price: "95", currencyCode: "", hasValidPrice: true }, "  ")).toEqual({
      price: null,
      currency: null,
    });
  });

  it("still follows the selling-price rule with a known currency", () => {
    expect(readSellingMoney({ price: "95", currencyCode: "QAR", hasValidPrice: false })).toEqual({
      price: null,
      currency: "QAR",
    });
  });
});

describe("readSellingPrice — the backend's price rule (A26)", () => {
  it("shows the price only when the market says it is valid", () => {
    expect(readSellingPrice({ price: "10.120", currencyCode: "KWD", hasValidPrice: true })).toBe(10.12);
    // A price without the valid flag is what the bag refuses: the card must not offer it.
    expect(readSellingPrice({ price: "10.120", currencyCode: "KWD", hasValidPrice: false })).toBeNull();
    expect(readSellingPrice({ price: "10.120", currencyCode: "KWD" })).toBeNull();
  });

  it("treats zero, negative and unreadable amounts as no price", () => {
    expect(readSellingPrice({ price: "0", hasValidPrice: true })).toBeNull();
    expect(readSellingPrice({ price: "-1", hasValidPrice: true })).toBeNull();
    expect(readSellingPrice({ price: "abc", hasValidPrice: true })).toBeNull();
    expect(readSellingPrice({ price: null, hasValidPrice: true })).toBeNull();
    expect(readSellingPrice(null)).toBeNull();
  });

  it("can read the amount from another field of the same summary", () => {
    expect(readSellingPrice({ hasValidPrice: true }, "63")).toBe(63);
    expect(readSellingPrice({ hasValidPrice: false }, "63")).toBeNull();
  });

  it("reads the currency code", () => {
    expect(readPriceCurrency({ currencyCode: " kwd " })).toBe("KWD");
    expect(readPriceCurrency({ currencyCode: "" })).toBeNull();
    expect(readPriceCurrency(undefined)).toBeNull();
  });
});
