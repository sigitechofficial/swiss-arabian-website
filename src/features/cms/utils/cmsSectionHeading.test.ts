import { describe, expect, it } from "vitest";
import { cmsSectionHeading } from "./cmsSectionHeading";

describe("cmsSectionHeading (D114)", () => {
  it("reads the admin's Heading field (title) first, as Sapil does", () => {
    expect(cmsSectionHeading({ title: " QA TEST audit gift sets ", heading: "Label" })).toBe("QA TEST audit gift sets");
  });
  it("falls back to the older heading field", () => {
    expect(cmsSectionHeading({ heading: "Best sellers" })).toBe("Best sellers");
  });
  it("nothing written: no English placeholder", () => {
    expect(cmsSectionHeading({ title: "  ", heading: null })).toBeUndefined();
  });
});
