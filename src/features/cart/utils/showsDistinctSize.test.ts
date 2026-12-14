import { describe, expect, it } from "vitest";
import { showsDistinctSize } from "./showsDistinctSize";

describe("showsDistinctSize (bag and order lines)", () => {
  it("hides a size that only repeats the product name, whatever its case, spacing or apostrophe", () => {
    expect(showsDistinctSize("The Collector’s Edition", "THE COLLECTOR'S EDITION")).toBe(false);
    expect(showsDistinctSize("Shaghaf  Oud", "shaghaf oud")).toBe(false);
  });

  it("hides the Default Title placeholder and empty sizes", () => {
    expect(showsDistinctSize("Shaghaf Oud", "Default Title")).toBe(false);
    expect(showsDistinctSize("Shaghaf Oud", null)).toBe(false);
    expect(showsDistinctSize("Shaghaf Oud", "  ")).toBe(false);
  });

  it("shows a real size", () => {
    expect(showsDistinctSize("Shaghaf Oud", "75 ml")).toBe(true);
  });
});
