import { describe, expect, it } from "vitest";
import {
  collectionsSection,
  featureCards,
  homeSectionSpace,
  homeTone,
  homeToneNext,
  notesShop,
  plansSection,
  productsBand,
  reviewsSection,
  sectionBlock,
  trendingSection,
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

describe("home section backgrounds take turns, as in the design", () => {
  it.each([
    ["why choose us", featureCards],
    ["product rows", productsBand],
    ["categories", collectionsSection],
    ["trending", trendingSection],
    ["fragrance notes", notesShop],
    ["reviews", reviewsSection],
    ["subscription plans", plansSection],
  ])("%s takes its turn and sets no background of its own", (_name, classes) => {
    expect(classes).toContain(homeTone);
    expect(classes.replace(homeTone, "")).not.toMatch(/(?:^|\s)bg-/);
  });

  it("every second toned section on the page is the deeper cream, whatever the order", () => {
    expect(homeTone).toContain("[--home-tone:var(--cream)]");
    expect(homeTone).toContain("nth-[even_of_.home-tone]:[--home-tone:var(--cream-2)]");
  });

  it("the FAQ after the sections is deeper cream when the last of them was cream", () => {
    expect(homeToneNext).toContain(":nth-child(odd_of_.home-tone):nth-last-child(1_of_.home-tone)");
    expect(homeToneNext).toContain("bg-[var(--cream-2)]");
  });
});
