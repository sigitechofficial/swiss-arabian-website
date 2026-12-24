import { describe, expect, it } from "vitest";
import { formatMoney, formatMoneyParts } from "./money";

/**
 * The price style for the seven core markets (price formatting review, 2026-12-24): Latin digits with
 * "." and "," by default in every language; the dirham and riyal written with their central banks'
 * signs on the left of the number (CBUAE, SAMA), the other currencies with their ISO code; ISO 4217
 * decimals (3 for KWD and OMR); whole amounts may drop ".00"; Eastern Arabic digits only on request,
 * then with the Arabic decimal and thousands marks. Signed amounts are one left-to-right isolate
 * (U+2066 … U+2069), so the sign stays on the number's left on right-to-left pages.
 */
const LRI = "\u2066";
const PDI = "\u2069";
const DIRHAM = "\u20C3";
const RIYAL = "\u20C1";

describe("price style, seven markets", () => {
  it.each([
    ["AED", 495, `${LRI}${DIRHAM}495.00${PDI}`],
    ["SAR", 495, `${LRI}${RIYAL}\u00A0495.00${PDI}`],
    ["QAR", 495, "QAR 495.00"],
    ["KWD", 12.5, "KWD 12.500"],
    ["OMR", 12.5, "OMR 12.500"],
    ["USD", 495, "USD 495.00"],
    ["GBP", 495, "GBP 495.00"],
  ])("%s %s → %s (Latin digits, the currency's decimals)", (currency, amount, expected) => {
    expect(formatMoney(amount, currency)).toBe(expected);
    // The same in every page language: the house style needs no locale.
    expect(formatMoney(amount, currency, { locale: "ar" })).toBe(expected);
  });

  it("groups thousands with a comma and keeps the decimal point", () => {
    expect(formatMoney(1250.5, "AED")).toBe(`${LRI}${DIRHAM}1,250.50${PDI}`);
    expect(formatMoney(1250.5, "KWD")).toBe("KWD 1,250.500");
  });

  it("drops the decimals of whole amounts only when asked (product cards), never a real fraction", () => {
    expect(formatMoney(495, "AED", { trimWholeAmounts: true })).toBe(`${LRI}${DIRHAM}495${PDI}`);
    expect(formatMoney(12, "KWD", { trimWholeAmounts: true })).toBe("KWD 12");
    expect(formatMoney(495.5, "AED", { trimWholeAmounts: true })).toBe(`${LRI}${DIRHAM}495.50${PDI}`);
    expect(formatMoney(12.5, "OMR", { trimWholeAmounts: true })).toBe("OMR 12.500");
  });

  it.each([
    ["AED", 495, `${LRI}${DIRHAM}\u0664\u0669\u0665\u066B\u0660\u0660${PDI}`],
    ["SAR", 495, `${LRI}${RIYAL}\u00A0\u0664\u0669\u0665\u066B\u0660\u0660${PDI}`],
    ["QAR", 495, "QAR \u0664\u0669\u0665\u066B\u0660\u0660"],
    ["KWD", 12.5, "KWD \u0661\u0662\u066B\u0665\u0660\u0660"],
    ["OMR", 12.5, "OMR \u0661\u0662\u066B\u0665\u0660\u0660"],
    ["USD", 495, "USD \u0664\u0669\u0665\u066B\u0660\u0660"],
    ["GBP", 495, "GBP \u0664\u0669\u0665\u066B\u0660\u0660"],
  ])("Eastern Arabic digits on request: %s %s → %s (٫ and ٬, never . or ,)", (currency, amount, expected) => {
    const text = formatMoney(amount, currency, { numerals: "arab" });
    expect(text).toBe(expected);
    expect(text).not.toMatch(/[0-9.,]/);
  });

  it("Eastern Arabic digits group thousands with the Arabic thousands mark", () => {
    expect(formatMoney(1250.5, "AED", { numerals: "arab" })).toBe(
      `${LRI}${DIRHAM}\u0661\u066C\u0662\u0665\u0660\u066B\u0665\u0660${PDI}`,
    );
  });

  it("the page language's own format keeps Latin digits unless Eastern Arabic is asked for", () => {
    const qar = formatMoney(495, "QAR", { display: "localized", locale: "ar" });
    expect(qar).toContain("495.00");
    expect(qar).toContain("ر.ق");
    const arab = formatMoney(495, "QAR", { display: "localized", locale: "ar", numerals: "arab" });
    expect(arab).toContain("\u0664\u0669\u0665\u066B\u0660\u0660");
    expect(arab).not.toMatch(/[0-9]/);
    expect(formatMoney(495, "AED", { display: "localized", locale: "ar" })).toBe(`${LRI}${DIRHAM}495.00${PDI}`);
  });

  it("price parts follow the digits asked for, and Latin digits by default in Arabic", () => {
    expect(formatMoneyParts(12.5, "KWD", { numerals: "arab" })).toEqual({
      currency: "KWD",
      amount: "\u0661\u0662\u066B\u0665\u0660\u0660",
    });
    expect(formatMoneyParts(495, "SAR", { numerals: "arab" })).toEqual({
      currency: RIYAL,
      amount: "\u00A0\u0664\u0669\u0665\u066B\u0660\u0660",
    });
    expect(formatMoneyParts(495, "QAR", { display: "localized", locale: "ar" })?.amount).toBe("495.00");
  });
});
