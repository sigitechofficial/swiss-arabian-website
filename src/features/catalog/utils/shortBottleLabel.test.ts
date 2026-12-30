import { describe, expect, it } from "vitest";
import { shortBottleLabel } from "./scentGroup";

describe("a bottle's label at a card's width", () => {
  it.each([
    ["EDP - 75ML", "EDP 75ML"],
    ["EDP - 25 ML", "EDP 25ML"],
    ["CPO-95ML", "CPO 95ML"],
    ["Extrait De Parfum - 100ML", "Extrait 100ML"],
    ["250 GRM", "250GRM"],
    ["'- 12ML", "12ML"],
    ["(R2B) · CPO 9 ML", "(R2B) · CPO 9ML"],
  ])("%s reads %s", (label, short) => expect(shortBottleLabel(label)).toBe(short));
});
