import { describe, expect, it } from "vitest";
import { pricedItem } from "./itemPrice";

// QA-111: a recommended product's price comes from its amount, never from the API's text, which
// is written in the page language's order ("160.00 AED" on Arabic pages).
describe("pricedItem", () => {
  it("gives the amount in the market's currency, with the product's id to ask for the shopper's price", () => {
    expect(pricedItem({ productId: "p1", amount: "160.00" }, "AED")).toEqual({ id: "p1", price: 160, currency: "AED" });
    expect(pricedItem({ amount: "1250.5" }, "SAR")).toEqual({ id: null, price: 1250.5, currency: "SAR" });
  });

  it("gives no price without an amount or a currency", () => {
    expect(pricedItem({ amount: null }, "AED")).toBeNull();
    expect(pricedItem({ amount: "160.00" }, null)).toBeNull();
    expect(pricedItem({ amount: "n/a" }, "AED")).toBeNull();
  });
});
