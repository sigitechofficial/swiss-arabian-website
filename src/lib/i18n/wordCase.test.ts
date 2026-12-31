import { describe, expect, it } from "vitest";
import { productNameWords, titleWords } from "./wordCase";

describe("titleWords", () => {
  it.each([
    ["BEST SELLERS", "Best Sellers"],
    ["SHAGHAF AMBER INFUSION MINI - 25 ML", "Shaghaf Amber Infusion Mini - 25 ML"],
    ["ROSE 01", "Rose 01"],
    ["L'EAU D’ÉTÉ", "L'eau D’été"],
    ["UAE", "UAE"],
    ["GIFTS & SETS", "Gifts & Sets"],
    // The same cases as on the server (677).
    ["THE COLLECTOR'S EDITION III", "The Collector's Edition III"],
    ["COLLECTION XI", "Collection XI"],
    ["HARMONY GIFT SET - I", "Harmony Gift Set - I"],
    ["OUD 24 HOURS", "Oud 24 Hours"],
    ["JANNET EL FIRDAUS (ER8E)", "Jannet El Firdaus (ER8E)"],
    ["JANNET EL FIRDAUS (BL)", "Jannet El Firdaus (BL)"],
    ["ACRYLIC BURNER (BLACK)", "Acrylic Burner (Black)"],
    ["DEHN EL OOD CPO", "Dehn El Ood CPO"],
    ["SANDALIA EG110 50ML", "Sandalia EG110 50ML"],
    ["OUD MUATTAR MUMTAZ - 250GM", "Oud Muattar Mumtaz - 250gm"],
    ["SHAGHAF OUD 3ml", "Shaghaf Oud 3ML"],
    ["WAFAA-3ML", "Wafaa-3ML"],
    ["ROSE-OUD", "Rose-Oud"],
    ["صندلية EG 110 - 95 مل", "صندلية EG 110 - 95 مل"],
    // Mixed: only the words written all in capitals change (owner 2026-12-31).
    ["ORIENTAL Oud", "Oriental Oud"],
    ["Oud MUATTAR Mumtaz - 250gm", "Oud Muattar Mumtaz - 250gm"],
    ["Rose EDP for the UAE", "Rose EDP for the UAE"],
    ["Collection III by NOIR", "Collection III by Noir"],
  ])("%s reads %s", (typed, shown) => expect(titleWords(typed)).toBe(shown));

  it.each(["Oud & Raspberry", "Official store in the UAE", "Shaghaf CPO 12ML", "iPhone", "شغف عود", "SA-OUD-12", "25%", ""])("%s stays as typed", (text) =>
    expect(titleWords(text)).toBe(text),
  );

  it("several blanks in a product's name become one", () => {
    expect(productNameWords("THE COLLECTOR'S  EDITION III ")).toBe("The Collector's Edition III");
    expect(productNameWords("The Collector’s  Edition")).toBe("The Collector’s Edition");
  });
});
