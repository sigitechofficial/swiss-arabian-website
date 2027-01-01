import { describe, expect, it } from "vitest";
import { distinctSize } from "./distinctSize";

describe("distinctSize (bag and order lines)", () => {
  it("hides a size that only repeats the product name, whatever its case, spacing or apostrophe", () => {
    expect(distinctSize("The Collector’s Edition", "THE COLLECTOR'S EDITION")).toBeNull();
    expect(distinctSize("Shaghaf  Oud", "shaghaf oud")).toBeNull();
  });

  it("hides the Default Title placeholder and empty sizes", () => {
    expect(distinctSize("Shaghaf Oud", "Default Title")).toBeNull();
    expect(distinctSize("Shaghaf Oud", null)).toBeNull();
    expect(distinctSize("Shaghaf Oud", "  ")).toBeNull();
  });

  it("shows a real size", () => {
    expect(distinctSize("Shaghaf Oud", "75 ml")).toBe("75 ml");
    expect(distinctSize("Shaghaf Oud", "EDP - 75ML")).toBe("EDP - 75ML");
    expect(distinctSize("Shaghaf Oud", "0.5 ml")).toBe("0.5 ml");
    expect(distinctSize("Shaghaf Oud", "05 Rose")).toBe("05 Rose");
  });

  it("hides an amount of nothing, as on a product without a size", () => {
    for (const size of ["0", "0 ml", "0ML", "0.00", "-", " - 0"]) expect(distinctSize("Turbo Lighter", size)).toBeNull();
  });

  it("drops a separator left by an empty part", () => {
    expect(distinctSize("Violet & Peach", "- 300ml")).toBe("300ml");
    expect(distinctSize("Violet & Peach", "EDP -")).toBe("EDP");
  });

  it("does not count a full stop at the end as another name", () => {
    expect(distinctSize("Shaghaf Vanilla Toffee Mini - 25 ML", "SHAGHAF VANILLA TOFFEE MINI - 25 ML.")).toBeNull();
    expect(distinctSize("Shaghaf Oud", "EDP - 75ML.")).toBe("EDP - 75ML");
  });
});
