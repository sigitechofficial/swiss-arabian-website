import { describe, expect, it } from "vitest";
import { formatMoney } from "@/lib/format/money";
import { itemPrice } from "./itemPrice";

// QA-111: a recommended product's price comes from its amount, never from the API's text, which
// is written in the page language's order ("160.00 AED" on Arabic pages).
describe("itemPrice", () => {
  it("draws the amount in the market's currency, with its sign", () => {
    expect(itemPrice({ amount: "160.00" }, "AED")).toBe(formatMoney(160, "AED"));
    expect(itemPrice({ amount: "1250.5" }, "SAR")).toBe(formatMoney(1250.5, "SAR"));
    expect(itemPrice({ amount: "160.00" }, "AED")).not.toContain("AED");
  });

  it("shows no price without an amount or a currency", () => {
    expect(itemPrice({ amount: null }, "AED")).toBeNull();
    expect(itemPrice({ amount: "160.00" }, null)).toBeNull();
    expect(itemPrice({ amount: "n/a" }, "AED")).toBeNull();
  });
});
