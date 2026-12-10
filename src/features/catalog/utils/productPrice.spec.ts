import { describe, expect, it } from "vitest";
import { canBuyNow, hasProductPrice } from "./productPrice";

describe("product price", () => {
  it("has a price only with an amount and a currency", () => {
    expect(hasProductPrice({ price: 250, currency: "AED" })).toBe(true);
    expect(hasProductPrice({ price: 250, currency: undefined })).toBe(false);
    expect(hasProductPrice({ price: null as unknown as number, currency: "AED" })).toBe(false);
  });

  /** UAE-G846: a sold-out PDP promised delivery in 1-2 days. */
  it("can be bought now only when priced, sold in the market and in stock", () => {
    expect(canBuyNow({ price: 250, currency: "AED" })).toBe(true);
    expect(canBuyNow({ price: 250, currency: "AED", isSellable: true, inStock: true })).toBe(true);
    expect(canBuyNow({ price: 250, currency: "AED", inStock: false })).toBe(false);
    expect(canBuyNow({ price: 250, currency: "AED", isSellable: false })).toBe(false);
    expect(canBuyNow({ price: 250, currency: undefined })).toBe(false);
  });
});
