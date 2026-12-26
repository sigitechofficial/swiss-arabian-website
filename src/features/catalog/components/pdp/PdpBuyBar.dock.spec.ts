import { describe, expect, it } from "vitest";
import { buyRowHeight, shouldDockBuyBar } from "./PdpBuyBar";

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

describe("buyRowHeight", () => {
  it("leaves out the iPhone safe-area room under the pinned bar, so the page keeps its height", () => {
    expect(buyRowHeight(99, 10, 44)).toBe(65);
    expect(buyRowHeight(65, 10, 10)).toBe(65);
  });
});
