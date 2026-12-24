import { describe, expect, it } from "vitest";
import { titleWords } from "./wordCase";

describe("titleWords", () => {
  it.each([
    ["BEST SELLERS", "Best Sellers"],
    ["SHAGHAF AMBER INFUSION MINI - 25 ML", "Shaghaf Amber Infusion Mini - 25 ML"],
    ["ROSE 01", "Rose 01"],
    ["L'EAU D’ÉTÉ", "L'eau D’été"],
    ["UAE", "UAE"],
    ["GIFTS & SETS", "Gifts & Sets"],
  ])("%s reads %s", (typed, shown) => expect(titleWords(typed)).toBe(shown));

  it.each(["Oud & Raspberry", "Official store in the UAE", "شغف عود", "SA-OUD-12", "25%", ""])("%s stays as typed", (text) =>
    expect(titleWords(text)).toBe(text),
  );
});
