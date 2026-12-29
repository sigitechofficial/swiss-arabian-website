import { describe, expect, it } from "vitest";
import { withHoverPicture, cardAddSlot, cardMedia, cardSizesSlot, cardName, cardScent, cardText, cardTextNoScent, productGridGap } from "./productCard";

// One height for every card, with the spare line of a short name at the card's foot (owner, 2026-12-26).
describe("the words under a card's photo", () => {
  it("keeps no empty line inside the scent or the name", () => {
    expect(cardScent).not.toMatch(/min-h-/);
    expect(cardName).not.toMatch(/min-h-/);
    expect(cardName).toContain("line-clamp-2");
    expect(cardScent).toContain("line-clamp-1");
  });

  it("reserves two name lines for the whole block, and counts what a card adds under its price", () => {
    expect(cardText).toContain("var(--name-lines,2)*var(--name-line)");
    for (const part of ["data-card-rating", "data-card-sizes-row", "data-card-offer-line", "data-card-note"]) {
      expect(cardText).toContain(`has-[[${part}]]`);
    }
    expect(cardTextNoScent).toContain("[--scent-line:0px]");
  });

  it("keeps room for one name line in a grid, where the row grows with a longer name", () => {
    expect(productGridGap).toContain("[--name-lines:1]");
  });

  it("lets the row count the photo's height, so an offer card beside it opens no gap above the names", () => {
    expect(cardMedia).toContain("overflow-clip");
    expect(cardMedia).not.toContain("overflow-hidden");
  });

  it("gives the photo, its hover picture and its button the same height on every screen", () => {
    const cap = "min-[768px]:max-h-[max(18rem,calc(100svh-17rem))]";
    expect(cardMedia).toContain(cap);
    expect(cardAddSlot).toContain(cap);
    expect(cardSizesSlot).toContain(`aspect-[18/19] ${cap}`);
    for (const part of [cardMedia, cardAddSlot]) {
      expect(part).toMatch(/ aspect-\[18\/19\] .*hover:none\)\]:aspect-\[4\/5\] max-\[767px\]:aspect-\[5\/7\]/);
    }
    expect(withHoverPicture("", true)).toContain("before:aspect-[18/19]");
    expect(withHoverPicture("", true)).toContain(cap.replace("max-h", "before:max-h"));
  });
});
