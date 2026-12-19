import { describe, expect, it } from "vitest";
import { displayPriceTotal, productDisplayPrice } from "./displayPrice";

const amber = { price: 180, currency: "AED", markdown: null };
const onSale = { price: 180, currency: "AED", markdown: { compareAtPrice: 220, percentOff: 18 } };

describe("productDisplayPrice: the one shopper-price rule (D56)", () => {
  it("an automatic discount below the price: that price now, the price before it struck, no percentage", () => {
    expect(productDisplayPrice(amber, 162)).toEqual({ now: 162, was: 180, percentOff: null, currency: "AED", source: "promo" });
  });

  it("an automatic discount on a marked-down product strikes the compare-at price (as SA's PromoPrice)", () => {
    expect(productDisplayPrice(onSale, 150)).toEqual({ now: 150, was: 220, percentOff: null, currency: "AED", source: "promo" });
  });

  it("a markdown only: the price now, the compare-at struck, the server's percentage", () => {
    expect(productDisplayPrice(onSale, null)).toEqual({ now: 180, was: 220, percentOff: 18, currency: "AED", source: "markdown" });
  });

  it("an offer price that is not below the price is ignored (shared promoPriceBelow)", () => {
    expect(productDisplayPrice(amber, 180)?.source).toBe("list");
    expect(productDisplayPrice(amber, 190)?.source).toBe("list");
    expect(productDisplayPrice(amber, 0)?.source).toBe("list");
    expect(productDisplayPrice(amber, Number.NaN)?.source).toBe("list");
  });

  it("the list price alone", () => {
    expect(productDisplayPrice(amber, null)).toEqual({ now: 180, was: null, percentOff: null, currency: "AED", source: "list" });
  });

  it("no price, or no currency: nothing (the screen reads unavailable), never a guessed currency", () => {
    expect(productDisplayPrice({ price: null, currency: "AED" }, 162)).toBeNull();
    expect(productDisplayPrice({ price: 180, currency: null }, 162)).toBeNull();
    expect(productDisplayPrice(null, 162)).toBeNull();
  });

  it("keeps a three-decimal currency's amount as sent (KWD)", () => {
    expect(productDisplayPrice({ price: 10.12, currency: "KWD" }, 9.108)).toMatchObject({ now: 9.108, was: 10.12, currency: "KWD" });
  });
});

describe("displayPriceTotal", () => {
  it("adds what each product costs now", () => {
    expect(displayPriceTotal([productDisplayPrice(amber, 162), productDisplayPrice({ price: 90, currency: "AED" }, null)])).toEqual({
      amount: 252,
      currency: "AED",
    });
  });

  it("no total when a product has no price, or the currencies differ, or the list is empty", () => {
    expect(displayPriceTotal([productDisplayPrice(amber, null), null])).toBeNull();
    expect(displayPriceTotal([productDisplayPrice(amber, null), productDisplayPrice({ price: 9, currency: "KWD" }, null)])).toBeNull();
    expect(displayPriceTotal([])).toBeNull();
  });
});

// One price from product page to bag (2026-12-19): before this shopper's answer, no amount.
describe("a pending display price", () => {
  it("keeps the list price only to size the slot, with no was-price or percentage", () => {
    const pending = productDisplayPrice(
      { price: 40, currency: "AED", markdown: { compareAtPrice: 50, percentOff: 20 } },
      32,
      20,
      true,
    );
    expect(pending).toEqual({ now: 40, was: null, percentOff: null, currency: "AED", source: "list", pending: true });
  });

  it("gives no total while any part is pending", () => {
    const known = productDisplayPrice({ price: 40, currency: "AED" }, null);
    const pending = productDisplayPrice({ price: 40, currency: "AED" }, null, null, true);
    expect(displayPriceTotal([known, pending])).toBeNull();
    expect(displayPriceTotal([known, known])).toEqual({ amount: 80, currency: "AED" });
  });
});
