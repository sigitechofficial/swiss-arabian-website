import { describe, expect, it } from "vitest";
import { cardFacts, productFactsLine, sizeInPageLanguage } from "./cardFacts";

describe("the card's line of facts (owner, 2026-12-28)", () => {
  it.each([
    ["EDP - 75ML", "UNISEX", { type: "EDP", who: "UNISEX", size: "75ML" }],
    ["EDP - For Her - 100ML", null, { type: "EDP", who: "WOMEN", size: "100ML" }],
    ["EDP - For Him- 50ML", null, { type: "EDP", who: "MEN", size: "50ML" }],
    ["Extrait De Parfum - 50 ML", null, { type: "Extrait", who: null, size: "50ML" }],
    ["12 ML", null, { type: null, who: null, size: "12ML" }],
    ["40 GRM", null, { type: null, who: null, size: "40G" }],
    ["GHARNN", null, { type: null, who: null, size: null }],
    ["3GPACN", null, { type: null, who: null, size: null }],
    ["0ML", null, { type: null, who: null, size: null }],
    // Pages in another script: the server writes the unit in the page's language (UAE-G1446).
    ["EDP - 80 مل", "UNISEX", { type: "EDP", who: "UNISEX", size: "80 مل" }],
    ["مستخلص عطر - 100 مل", null, { type: null, who: null, size: "100 مل" }],
    ["CPO - 9مل", null, { type: "CPO", who: null, size: "9 مل" }],
    ["- 96 جرام", null, { type: null, who: null, size: "96 جرام" }],
    ["٢٢٠ غرام", null, { type: null, who: null, size: "٢٢٠ غرام" }],
    ["EDP - 80 мл", null, { type: "EDP", who: null, size: "80 мл" }],
    ["0 مل", null, { type: null, who: null, size: null }],
    ["غير متوفر", null, { type: null, who: null, size: null }],
    [null, null, { type: null, who: null, size: null }],
  ] as const)("reads %s", (formatLabel, targetGender, facts) => {
    expect(cardFacts({ formatLabel, targetGender })).toEqual(facts);
  });
});

describe("the size on a page in another script (UAE-G1446)", () => {
  it.each([
    ["100ML", "ar", "100 مل"],
    ["100ML", "ar-AE", "100 مل"],
    ["100ML", "en", "100ML"],
    ["100ML", "fr", "100ML"],
    ["75 مل", "ar", "75 مل"],
    ["100ML", null, "100ML"],
  ])("%s on a page in %s is %s", (size, locale, shown) => {
    expect(sizeInPageLanguage(size, locale)).toBe(shown);
  });

  it("takes any language's own word for the unit", () => {
    expect(sizeInPageLanguage("40G", "ar")).toMatch(/^40 \p{Script=Arabic}+$/u);
    expect(sizeInPageLanguage("100ML", "ru")).toBe("100 мл");
  });
});

describe("the product page's line, built as the cards' (owner, 2026-12-31)", () => {
  const who = (key: string) => ({ "card.for.men": "Men", "card.for.women": "Women", "card.for.unisex": "Unisex" })[key] ?? key;

  it.each([
    [{ formatLabel: "EDP - For Him - 100ML", targetGender: null }, "EDP · Men · 100ML"],
    [{ formatLabel: "EDP - For Him - 100ML", targetGender: "MEN" as const }, "EDP · Men · 100ML"],
    [{ formatLabel: "EDP-50ML", targetGender: "UNISEX" as const }, "EDP · Unisex · 50ML"],
    [{ formatLabel: "Extrait de Parfum - 50 ML", targetGender: null }, "Extrait · 50ML"],
    [{ formatLabel: "CPO - 12ML", targetGender: "WOMEN" as const }, "CPO · Women · 12ML"],
  ])("%o reads %s", (product, line) => {
    expect(productFactsLine(product, who, "en-us")).toBe(line);
  });

  it("leaves a set of several bottles and a label with nothing to read to the typed text", () => {
    expect(productFactsLine({ formatLabel: "50 ML + 12 ML", targetGender: null }, who, "en-us")).toBeNull();
    expect(productFactsLine({ formatLabel: "Gift box", targetGender: "MEN" }, who, "en-us")).toBeNull();
    expect(productFactsLine({ formatLabel: null, targetGender: null }, who, "en-us")).toBeNull();
  });

  it("writes the size as the page's language does", () => {
    expect(productFactsLine({ formatLabel: "EDP - 100ML", targetGender: "MEN" }, () => "رجالي", "ar")).toBe("EDP · رجالي · 100 مل");
  });
});
