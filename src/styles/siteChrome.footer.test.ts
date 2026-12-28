import { describe, expect, it } from "vitest";
import { footerNewsletterInput, footerTop } from "./siteChrome";

/** 2026-12-28: the footer's email box made every page 34 to 52px wider than a 320px phone. */
describe("the footer on a small phone", () => {
  it("lets the newsletter's column and its box get as narrow as the screen", () => {
    expect(footerTop.split(" ")).toContain("grid-cols-[minmax(0,1fr)]");
    expect(footerNewsletterInput.split(" ")).toContain("min-w-0");
  });
});
