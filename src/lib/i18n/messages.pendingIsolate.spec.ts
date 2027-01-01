import { describe, expect, it } from "vitest";
import { createTranslator } from "./messages";

describe("an English text waiting for its translation on an Arabic page (tester 2026-12-13)", () => {
  it("reads left to right as a whole: wrapped in a first-strong isolate", () => {
    const t = createTranslator("ar", {});
    expect(t("promo.endsOn", { date: "18 ديسمبر" })).toMatch(/^\u2068Ends .*\u2069$/);
  });

  it("a text of no words is never waiting: with Arabic in it, it reads as Arabic", () => {
    const t = createTranslator("ar", { "checkout.pickup.period": "{from}–{to}" });
    expect(t("checkout.pickup.period", { from: "12:00 م", to: "2:00 م" })).toBe("\u206812:00 م\u2069–\u20682:00 م\u2069");
    // Figures alone keep their order, left to right.
    expect(t("checkout.pickup.period", { from: "12:00", to: "14:00" })).toBe("\u2068\u206812:00\u2069–\u206814:00\u2069\u2069");
    expect(createTranslator("ar", {})("orders.moreProducts", { count: 3 })).toBe("\u2068+3\u2069");
  });

  it("leaves a translated text and every English page alone", () => {
    const ar = createTranslator("ar", { "promo.endsOn": "ينتهي في {date}" });
    const translated = ar("promo.endsOn", { date: "18 ديسمبر" });
    expect(translated.startsWith("ينتهي في")).toBe(true);
    expect(translated.endsWith("\u2069") && translated.startsWith("\u2068")).toBe(false);
    const en = createTranslator("en", {});
    expect(en("promo.endsOn", { date: "18 December" })).toBe("Ends 18 December");
  });
});
