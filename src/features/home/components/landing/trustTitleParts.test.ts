import { describe, expect, it } from "vitest";
import { trustTitleParts } from "./LandingFeatureCards";

describe("trust box titles (C42)", () => {
  it("a label and a value stay on two lines, the value bold", () => {
    expect(trustTitleParts("Since", "1974")).toEqual({
      label: "Since",
      value: "1974",
    });
    expect(trustTitleParts("Over", "6,000,000+")).toEqual({
      label: "Over",
      value: "6,000,000+",
    });
  });

  it("words are one title", () => {
    expect(trustTitleParts("East", "meets West")).toEqual({
      title: "East meets West",
    });
    expect(trustTitleParts("Official", "store")).toEqual({
      title: "Official store",
    });
    expect(trustTitleParts("Free returns", null)).toEqual({
      title: "Free returns",
    });
  });
});
