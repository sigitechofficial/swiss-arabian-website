import { describe, expect, it } from "vitest";
import { giftGridColumns, giftWindowSize } from "./giftWindow";

describe("the free-gift window (owner, 2026-12-23)", () => {
  it("is as wide as its gifts need", () => {
    expect([0, 1, 2, 3, 4, 9].map(giftWindowSize)).toEqual(["sm", "sm", "md", "ml", "lg", "lg"]);
  });

  it("puts a single gift in the middle, never beside an empty column", () => {
    expect(giftGridColumns(1)).toContain("grid-cols-1");
    expect(giftGridColumns(1)).not.toContain("grid-cols-2");
    expect(giftGridColumns(2)).toContain("max-[599px]:grid-cols-2");
  });
});
