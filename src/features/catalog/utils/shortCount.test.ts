import { describe, expect, it } from "vitest";
import { intlLocale } from "@/lib/i18n/locales";
import { shortCount } from "./shortCount";

/** How the language itself writes a round number short: "1.2k" in British English, "1,2 k" in French. */
const inTheLanguage = (round: number, locale: string) =>
  new Intl.NumberFormat(intlLocale(locale), { notation: "compact", numberingSystem: "latn" }).format(round);

describe("shortCount", () => {
  it.each([
    [7, 7, "7"],
    [999, 999, "999"],
    [1000, 1000, "1"],
    [1234, 1200, "1.2"],
    [1999, 1900, "1.9"],
    [12345, 12000, "12"],
    [123456, 123000, "123"],
    [1250000, 1200000, "1.2"],
  ])("%i is written as %i, never rounded up", (count, round, digits) => {
    const short = shortCount(count, "en");
    expect(short).toBe(inTheLanguage(round, "en"));
    expect(short.replace(/\p{L}+$/u, "")).toBe(digits);
  });

  it("speaks the shopper's language, with Latin digits", () => {
    for (const locale of ["ar", "fr"]) expect(shortCount(1234, locale)).toBe(inTheLanguage(1200, locale));
    expect(shortCount(1234, "ar")).toMatch(/^1\.2\s\D+$/);
    expect(shortCount(1234, "fr")).toMatch(/^1,2\s\D+$/);
  });
});
