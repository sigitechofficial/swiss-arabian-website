import { describe, expect, it } from "vitest";
import {
  homeSectionSpace,
  notesShop,
  plansSection,
  productsBand,
  reviewsSection,
  sectionBlock,
} from "./landingChrome";

/** Classes that set the vertical padding of a section (py-*, pt-*, pb-*). */
function verticalPadding(classes: string): string[] {
  return classes.split(/\s+/).filter((name) => /^(?:[\w-]+:)*p[ytb]-/.test(name));
}

describe("home section spacing", () => {
  it("is the same above and below", () => {
    expect(verticalPadding(homeSectionSpace)).toEqual([expect.stringMatching(/^py-/)]);
  });

  it.each([
    ["product rows", productsBand],
    ["fragrance notes", notesShop],
    ["reviews", reviewsSection],
    ["text block", sectionBlock],
    ["subscription plans", plansSection],
  ])("%s use the one home rhythm and no spacing of their own", (_name, classes) => {
    expect(verticalPadding(classes)).toEqual(verticalPadding(homeSectionSpace));
  });
});
