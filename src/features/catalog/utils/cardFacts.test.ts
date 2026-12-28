import { describe, expect, it } from "vitest";
import { cardFacts } from "./cardFacts";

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
