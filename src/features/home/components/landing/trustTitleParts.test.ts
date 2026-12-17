import { describe, expect, it } from "vitest";
import { trustTitleParts } from "./LandingFeatureCards";

// Every trust box has the same shape (owner, 2026-12-18; replaces C42's "numbers only" rule).
describe("trust box titles", () => {
  it("two lines: line 1 regular, line 2 bold, for words and numbers alike", () => {
    expect(trustTitleParts("Since", "1974")).toEqual({
      label: "Since",
      value: "1974",
    });
    expect(trustTitleParts("East", "meets West")).toEqual({
      label: "East",
      value: "meets West",
    });
    expect(trustTitleParts("Shop with", "confidence")).toEqual({
      label: "Shop with",
      value: "confidence",
    });
    expect(trustTitleParts("6,000,000+", "bottles")).toEqual({
      label: "6,000,000+",
      value: "bottles",
    });
  });

  it("one line is one bold title", () => {
    expect(trustTitleParts("Free returns", null)).toEqual({
      title: "Free returns",
    });
    expect(trustTitleParts("  Official store ", "  ")).toEqual({
      title: "Official store",
    });
  });
});
