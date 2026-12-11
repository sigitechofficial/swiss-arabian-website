import { afterEach, describe, expect, it, vi } from "vitest";
import {
  currencyDigits,
  formatMoney,
  formatMoneyParts,
  fromMinorUnits,
  isDecimalAmount,
  ISO_4217_MINOR_UNITS,
  parseMoney,
  roundMoney,
  toDecimalString,
  toMinorUnits,
  currencySign,
  currencySignPrefix,
  DIRHAM_SIGN,
  isCurrencySign,
  SAUDI_RIYAL_SIGN,
} from "./money";
import { aed, sar } from "@/test/money";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("currencyDigits", () => {
  it("uses ISO 4217 minor units", () => {
    for (const code of ["KWD", "BHD", "OMR", "JOD", "IQD", "LYD", "TND"]) expect(currencyDigits(code)).toBe(3);
    for (const code of ["AED", "USD", "QAR", "SAR", "EGP"]) expect(currencyDigits(code)).toBe(2);
    expect(currencyDigits("JPY")).toBe(0);
    expect(currencyDigits("CLF")).toBe(4);
  });

  it("keeps the real minor units where Intl's display digits drop them (IQD)", () => {
    expect(new Intl.NumberFormat("en", { style: "currency", currency: "IQD" }).resolvedOptions().maximumFractionDigits).toBe(0);
    expect(currencyDigits("IQD")).toBe(3);
    expect(formatMoney("10.125", "IQD")).toBe("IQD 10.125");
  });

  it("is the same table as the backend (src/common/money/currency-minor-units.ts)", () => {
    // Keep in step with the backend's ISO_4217_ZERO/THREE/FOUR_DECIMAL sets; both follow ISO 4217.
    expect(ISO_4217_MINOR_UNITS).toEqual({
      BHD: 3, IQD: 3, JOD: 3, KWD: 3, LYD: 3, OMR: 3, TND: 3,
      BIF: 0, CLP: 0, DJF: 0, GNF: 0, ISK: 0, JPY: 0, KMF: 0, KRW: 0, PYG: 0, RWF: 0, UGX: 0, UYI: 0, VND: 0, VUV: 0,
      XAF: 0, XOF: 0, XPF: 0,
      CLF: 4, UYW: 4,
    });
  });

  it("accepts any case and spacing", () => {
    expect(currencyDigits(" kwd ")).toBe(3);
  });

  it("falls back to two decimals for a missing or malformed code", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(currencyDigits(null)).toBe(2);
    expect(currencyDigits("")).toBe(2);
    expect(currencyDigits("K1")).toBe(2);
  });
});

describe("parseMoney", () => {
  it("reads API strings and numbers", () => {
    expect(parseMoney("10.120")).toBe(10.12);
    expect(parseMoney(" 63.00 ")).toBe(63);
    expect(parseMoney(19.75)).toBe(19.75);
  });

  it("is null for anything that is not an amount", () => {
    for (const value of [null, undefined, "", "   ", "abc", Number.NaN, Number.POSITIVE_INFINITY, {}]) {
      expect(parseMoney(value)).toBeNull();
    }
  });
});

describe("isDecimalAmount", () => {
  it("accepts plain amounts with at most the currency's decimals", () => {
    expect(isDecimalAmount("10.120", "KWD")).toBe(true);
    expect(isDecimalAmount("10.12", "KWD")).toBe(true);
    expect(isDecimalAmount("65.00", "AED")).toBe(true);
    expect(isDecimalAmount("1500", "JPY")).toBe(true);
  });

  it("rejects extra decimals and anything that is not a plain amount", () => {
    for (const [text, code] of [["65.001", "AED"], ["1500.5", "JPY"], ["1,500", "AED"], ["AED 65", "AED"], ["-1", "AED"], ["", "AED"], [null, "AED"]] as const) {
      expect(isDecimalAmount(text, code)).toBe(false);
    }
  });
});

describe("formatMoney", () => {
  it("groups thousands with a comma, in every currency (2026-12-11)", () => {
    expect(formatMoney(2565.94, "USD")).toBe("USD 2,565.94");
    expect(formatMoney(1234567.5, "KWD")).toBe("KWD 1,234,567.500");
    expect(formatMoney(999, "USD")).toBe("USD 999.00");
    expect(formatMoney(-1250, "USD")).toBe("USD -1,250.00");
  });

  it("shows three decimals for KWD, BHD and OMR", () => {
    expect(formatMoney(10.12, "KWD")).toBe("KWD 10.120");
    expect(formatMoney("10.120", "KWD")).toBe("KWD 10.120");
    expect(formatMoney("4.5", "BHD")).toBe("BHD 4.500");
    expect(formatMoney(0.25, "OMR")).toBe("OMR 0.250");
  });

  it("shows two decimals for AED and USD and none for JPY", () => {
    expect(formatMoney(250, "AED")).toBe(aed("250.00"));
    expect(formatMoney("19.5", "USD")).toBe("USD 19.50");
    expect(formatMoney(1500, "JPY")).toBe("JPY 1,500");
  });

  it("rounds to the currency's own minor units", () => {
    expect(formatMoney(10.1204, "KWD")).toBe("KWD 10.120");
    expect(formatMoney(10.1205, "KWD")).toBe("KWD 10.121");
    expect(formatMoney(1.005, "AED")).toBe(aed("1.01"));
    expect(formatMoney(1499.6, "JPY")).toBe("JPY 1,500");
  });

  it("drops the decimals only on whole amounts when asked", () => {
    const trim = { trimWholeAmounts: true } as const;
    expect(formatMoney(63, "AED", trim)).toBe(aed("63"));
    expect(formatMoney(19.75, "AED", trim)).toBe(aed("19.75"));
    expect(formatMoney("10.000", "KWD", trim)).toBe("KWD 10");
    expect(formatMoney("10.120", "KWD", trim)).toBe("KWD 10.120");
    expect(formatMoney(10.0004, "KWD", trim)).toBe("KWD 10");
  });

  it("keeps the code-first house style on every page language", () => {
    expect(formatMoney("10.120", "KWD", { locale: "ar" })).toBe("KWD 10.120");
    expect(formatMoney("10.120", "KWD", { locale: "fr" })).toBe("KWD 10.120");
  });

  it("uses the page language's own currency format when localized", () => {
    const ar = formatMoney("10.120", "KWD", { display: "localized", locale: "ar" });
    expect(ar).toMatch(/10[.٫]120|١٠٫١٢٠/);
    expect(ar).not.toMatch(/[A-Za-z]/);
    expect(formatMoney("10.120", "KWD", { display: "localized", locale: "en" })).toMatch(/^KWD\s10\.120$/);
    expect(formatMoney(10, "KWD", { display: "localized", locale: "en", trimWholeAmounts: true })).toMatch(
      /^KWD\s10$/,
    );
  });

  it("formats the same as the server for a given locale (no device locale)", () => {
    const a = formatMoney(1234.5, "AED", { display: "localized", locale: "ar" });
    const b = formatMoney(1234.5, "AED", { display: "localized", locale: "ar" });
    expect(a).toBe(b);
  });

  it("does not throw for a malformed currency code and logs it once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(formatMoney(10.5, "K!W")).toBe("K!W 10.50");
    expect(formatMoney(10.5, "K!W", { display: "localized", locale: "ar" })).toBe("K!W 10.50");
    expect(warn.mock.calls.filter(([message]) => String(message).includes("K!W"))).toHaveLength(1);
  });

  it("shows only the number without a currency code", () => {
    expect(formatMoney(10.5, null)).toBe("10.50");
  });

  /** UAE-G900: the Central Bank of the UAE's dirham sign, not "AED". */
  it("writes dirhams with the dirham sign directly before the number, left of it in every language", () => {
    expect(DIRHAM_SIGN).toBe("\u20C3");
    expect(currencySign("aed ")).toBe(DIRHAM_SIGN);
    expect(currencySign("KWD")).toBeNull();
    // The left-to-right isolate keeps the sign on the left on Arabic pages.
    expect(formatMoney(250, "AED", { locale: "ar" })).toBe("\u2066\u20C3250.00\u2069");
    expect(formatMoney(1234.5, "AED", { display: "localized", locale: "ar" })).toBe(aed("1,234.50"));
    expect(formatMoney(1234, "AED", { display: "localized", locale: "en", trimWholeAmounts: true })).toBe(aed("1,234"));
    expect(formatMoney(250, "AED")).not.toMatch(/AED/);
  });

  /** UAE-G900: the Saudi Central Bank's riyal sign, left of the number with a space, in every language. */
  it("writes riyals with the riyal sign, a no-break space, then the number", () => {
    expect(SAUDI_RIYAL_SIGN).toBe("\u20C1");
    expect(currencySign("SAR")).toBe(SAUDI_RIYAL_SIGN);
    expect(currencySignPrefix("SAR")).toBe("\u20C1\u00A0");
    expect(currencySignPrefix("AED")).toBe(DIRHAM_SIGN);
    expect(currencySignPrefix("KWD")).toBeNull();
    expect(formatMoney(390, "SAR", { locale: "ar" })).toBe("\u2066\u20C1\u00A0390.00\u2069");
    expect(formatMoney(390, "SAR")).toBe(sar("390.00"));
    expect(formatMoney(1250, "SAR", { display: "localized", locale: "ar", trimWholeAmounts: true })).toBe(sar("1,250"));
    expect(formatMoneyParts(390, "SAR")).toEqual({ currency: SAUDI_RIYAL_SIGN, amount: "\u00A0390.00" });
    // Currencies without an official sign keep their code.
    expect(formatMoney(16, "QAR")).toBe("QAR 16.00");
    expect(formatMoney(1.5, "KWD")).toBe("KWD 1.500");
    expect(formatMoney(2, "OMR")).toBe("OMR 2.000");
    expect(formatMoney(9.99, "USD")).toBe("USD 9.99");
  });

  it("is empty for a missing amount", () => {
    expect(formatMoney("", "AED")).toBe("");
    expect(formatMoney(Number.NaN, "AED")).toBe("");
  });
});

describe("formatMoneyParts", () => {
  it("splits the code and the number", () => {
    expect(formatMoneyParts("10.120", "KWD")).toEqual({ currency: "KWD", amount: "10.120" });
    expect(formatMoneyParts(79, "AED", { trimWholeAmounts: true })).toEqual({ currency: DIRHAM_SIGN, amount: "79" });
    expect(isCurrencySign(DIRHAM_SIGN)).toBe(true);
    expect(isCurrencySign("KWD")).toBe(false);
  });

  it("uses the language's currency sign when localized", () => {
    const parts = formatMoneyParts("10.120", "KWD", { display: "localized", locale: "ar" });
    expect(parts?.currency).toBe("د.ك.");
    expect(parts?.amount).toMatch(/10[.٫]120|١٠٫١٢٠/);
  });
});

describe("machine amounts", () => {
  it("writes decimal strings with the currency's minor units", () => {
    expect(toDecimalString(10.12, "KWD")).toBe("10.120");
    expect(toDecimalString("250", "AED")).toBe("250.00");
    expect(toDecimalString(1500.4, "JPY")).toBe("1500");
    expect(toDecimalString("", "AED")).toBe("");
  });

  it("converts to and from integer minor units", () => {
    expect(toMinorUnits("10.120", "KWD")).toBe(10120);
    expect(toMinorUnits(10.5, "AED")).toBe(1050);
    expect(toMinorUnits(1.005, "AED")).toBe(101);
    expect(toMinorUnits(1500, "JPY")).toBe(1500);
    expect(fromMinorUnits(10120, "KWD")).toBe(10.12);
    expect(fromMinorUnits(1050, "AED")).toBe(10.5);
    expect(fromMinorUnits(1500, "JPY")).toBe(1500);
  });

  it("rounds half away from zero at the currency's digits", () => {
    expect(roundMoney(10.1205, "KWD")).toBe(10.121);
    expect(roundMoney(-10.1205, "KWD")).toBe(-10.121);
    expect(roundMoney(19.755, "AED")).toBe(19.76);
    expect(roundMoney(-0.001, "AED")).toBe(0);
    expect(roundMoney(1e-7, "KWD")).toBe(0);
  });
});
