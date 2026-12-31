import { describe, expect, it } from "vitest";
import * as siteChrome from "./siteChrome";

const { footerNewsletterInput, footerTop } = siteChrome;

/** 2026-12-28: the footer's email box made every page 34 to 52px wider than a 320px phone. */
describe("the footer on a small phone", () => {
  it("lets the newsletter's column and its box get as narrow as the screen", () => {
    expect(footerTop.split(" ")).toContain("grid-cols-[minmax(0,1fr)]");
    expect(footerNewsletterInput.split(" ")).toContain("min-w-0");
  });
});

/** Owner, 2026-12-31: nothing in the footer is bold, only medium. */
describe("the footer's weights", () => {
  it("has nothing heavier than medium", () => {
    const footer = Object.entries(siteChrome).filter(([name, value]) => /footer/i.test(name) && typeof value === "string");
    expect(footer.length).toBeGreaterThan(10);
    expect(footer.filter(([, value]) => /font-(semibold|bold|extrabold|black)/.test(String(value))).map(([name]) => name)).toEqual([]);
  });
});
