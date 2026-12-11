import { describe, expect, it } from "vitest";
import { formatMoney, formatPriceText } from "./money";

describe("formatPriceText (QA-12c: API price text in the bag rails)", () => {
  it("draws '<code> <amount>' with the currency sign", () => {
    expect(formatPriceText("AED 240.00")).toBe(formatMoney(240, "AED"));
    expect(formatPriceText("SAR 1,250.50")).toBe(formatMoney(1250.5, "SAR"));
  });
  it("leaves other text alone", () => {
    expect(formatPriceText("From AED 99")).toBe("From AED 99");
    expect(formatPriceText(null)).toBeNull();
  });
});
