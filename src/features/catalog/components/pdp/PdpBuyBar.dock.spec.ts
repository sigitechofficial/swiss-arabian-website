import { describe, expect, it } from "vitest";
import { shouldDockBuyBar } from "./PdpBuyBar";

/** A 390x664 phone with an 89px header and a 72px bar. */
const at = (slotTop: number, footerTop = 5000) =>
  shouldDockBuyBar({
    slotTop,
    slotBottom: slotTop + 72,
    barHeight: 72,
    viewportHeight: 664,
    headerBottom: 89,
    footerTop,
  });

describe("PDP buy bar docking (UAE-G829)", () => {
  it("docks while the buy box is still below the fold", () => {
    expect(at(900)).toBe(true);
  });

  it("stays in the page while the buy box is on screen", () => {
    expect(at(300)).toBe(false);
  });

  it("docks again once the shopper scrolls past it (notes, reviews)", () => {
    expect(at(-400)).toBe(true);
  });

  it("steps aside when the footer is in view", () => {
    expect(at(-2000, 500)).toBe(false);
  });
});
