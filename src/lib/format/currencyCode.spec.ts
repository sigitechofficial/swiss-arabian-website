import { describe, expect, it } from "vitest";
import { firstCurrencyCode, formatMoney, readCurrencyCode } from "./money";

describe("readCurrencyCode — no default currency", () => {
  it("reads an ISO 4217 code as the data sends it", () => {
    expect(readCurrencyCode("KWD")).toBe("KWD");
    expect(readCurrencyCode(" qar ")).toBe("QAR");
  });

  it("is null for a missing or unreadable code, never AED", () => {
    expect(readCurrencyCode(undefined)).toBeNull();
    expect(readCurrencyCode(null)).toBeNull();
    expect(readCurrencyCode("")).toBeNull();
    expect(readCurrencyCode("  ")).toBeNull();
    expect(readCurrencyCode("KD")).toBeNull();
    expect(readCurrencyCode("د.ك")).toBeNull();
    expect(readCurrencyCode(414)).toBeNull();
  });
});

describe("firstCurrencyCode", () => {
  it("takes the first readable code in order of trust", () => {
    expect(firstCurrencyCode(null, " kwd", "AED")).toBe("KWD");
    expect(firstCurrencyCode(undefined, "", "QAR")).toBe("QAR");
  });

  it("is null when nothing names a currency", () => {
    expect(firstCurrencyCode()).toBeNull();
    expect(firstCurrencyCode(null, undefined, "")).toBeNull();
  });
});

describe("formatMoney without a currency", () => {
  it("writes the amount alone instead of guessing a currency", () => {
    expect(formatMoney(10.12, null)).toBe("10.12");
    expect(formatMoney(10.12, null)).not.toContain("AED");
  });
});
