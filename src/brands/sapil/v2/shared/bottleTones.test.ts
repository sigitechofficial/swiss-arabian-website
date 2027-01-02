import { describe, expect, it } from "vitest";
import { bottleTones, ownBottleColour } from "./bottleTones";

describe("bottleTones", () => {
  it("makes the four v2 shades from the admin's bottle colour", () => {
    expect(bottleTones("#efb0b2")).toEqual({ pastel: "#f9e3e4", room: "#2f2525", accent: "#f4c9cb", deep: "#9b7274" });
  });

  it("reads a colour written with capitals or spaces around it", () => {
    expect(bottleTones(" #EFB0B2 ")?.accent).toBe("#f4c9cb");
  });

  it("gives nothing for a missing or malformed colour, so the design's own colour stands in", () => {
    expect(bottleTones(null)).toBeNull();
    expect(bottleTones("")).toBeNull();
    expect(bottleTones("pink")).toBeNull();
    expect(bottleTones("#fff")).toBeNull();
  });
});

describe("ownBottleColour", () => {
  it("keeps the design's colours while the admin still holds the colour seeded from the design", () => {
    expect(ownBottleColour("musk-to-dawn", "#efb0b3")).toBeNull();
    expect(ownBottleColour("musk-to-dawn", " #EFB0B3 ")).toBeNull();
  });

  it("lets the admin lead once someone sets another colour, or for a bottle the design has no colour for", () => {
    expect(ownBottleColour("musk-to-dawn", "#e89aa0")).toBe("#e89aa0");
    expect(ownBottleColour("inferno-rush", "#c8102e")).toBe("#c8102e");
  });

  it("gives nothing without a colour", () => {
    expect(ownBottleColour("musk-to-dawn", null)).toBeNull();
    expect(ownBottleColour("musk-to-dawn", "")).toBeNull();
  });
});
