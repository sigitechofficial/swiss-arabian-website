import { describe, expect, it } from "vitest";
import { taxSummary } from "./taxSummary";

describe("taxSummary (UAE-G451)", () => {
  const display = { pricesIncludeTax: true, taxLabel: "VAT", taxLabels: { en: "VAT", ar: "ضريبة القيمة المضافة" } };

  it("is included when the server says prices include it, named in the page's language", () => {
    expect(taxSummary(display, "9.52", "ar", "word")).toEqual({
      kind: "INCLUDED",
      name: "ضريبة القيمة المضافة",
      amount: 9.52,
    });
  });

  it("is added when the server says prices exclude it", () => {
    expect(taxSummary({ ...display, pricesIncludeTax: false }, 5, "en", "word")?.kind).toBe("ADDED");
  });

  it("has no row without tax or without the server's tax display", () => {
    expect(taxSummary(display, "0", "en", "word")).toBeNull();
    expect(taxSummary(null, "5", "en", "word")).toBeNull();
  });

  it("uses the brand's worded VAT only when the policy has no label", () => {
    expect(taxSummary({ pricesIncludeTax: false, taxLabel: "", taxLabels: null }, 5, "ar", "ضريبة")?.name).toBe("ضريبة");
  });
});
