import { describe, expect, it } from "vitest";
import { cartCurrency } from "./cartCurrency";

describe("cartCurrency", () => {
  it("prefers the cart totals, then the lines, then the market", () => {
    expect(
      cartCurrency({
        totalsCurrency: "SAR",
        lines: [{ currency: "QAR" }],
        marketCurrency: "AED",
      }),
    ).toBe("SAR");
    expect(
      cartCurrency({
        totalsCurrency: null,
        lines: [{ currency: "QAR" }],
        marketCurrency: "AED",
      }),
    ).toBe("QAR");
    expect(cartCurrency({ lines: [], marketCurrency: "QAR" })).toBe("QAR");
  });

  it("skips lines without a currency and reads codes strictly", () => {
    expect(cartCurrency({ lines: [{ currency: "" }, { currency: " kwd " }], marketCurrency: "AED" })).toBe("KWD");
  });

  it("is null when neither the cart nor the market names a currency, never AED", () => {
    expect(cartCurrency({ totalsCurrency: null, lines: [{ currency: null }], marketCurrency: null })).toBeNull();
    expect(cartCurrency({})).toBeNull();
  });
});
