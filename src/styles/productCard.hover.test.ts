import { describe, expect, it } from "vitest";
import { gridCard, productCard, stripCard, trendCard, withHoverPicture } from "./productCard";

/**
 * C61: the white hover layer (the second picture fading in) was on every card, so cards with one
 * picture, Recently viewed, and cards whose second picture had not loaded went white on hover.
 */
describe("hover picture layer (C61)", () => {
  it("no card style carries the layer by itself", () => {
    for (const card of [productCard, gridCard, stripCard, trendCard]) {
      expect(card).not.toContain("before:bg-white");
    }
  });

  it("a card gets it only once its hover picture has loaded", () => {
    expect(withHoverPicture(productCard, false)).toBe(productCard);
    expect(withHoverPicture(productCard, true)).toContain("before:bg-white");
    expect(withHoverPicture(trendCard, true)).toContain("hover:before:opacity-100");
  });
});
