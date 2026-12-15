import { describe, expect, it } from "vitest";
import { sanitizePageHtml } from "@/lib/html/sanitizePageHtml";
import { storySectionsFromHtml } from "./storySections";

const img = (name: string) => `<p><img src="https://cdn.example.test/${name}.webp" alt=""></p>`;
// The shape of the imported UAE story: two banner blocks, chapters, a closing text-only block.
const uae = sanitizePageHtml(
  `<div>${img("banner-wide")}</div>\n<div>${img("banner-square")}</div>\n` +
    `<div>${img("chairman")}<h4>SINCE 1974</h4><p>The first perfume house.</p></div>\n` +
    `<div><h4>WHO WE ARE</h4><p>Our name is our promise.</p></div>`,
);

describe("storySectionsFromHtml: a market's story read as a banner and chapters", () => {
  it("two picture-only blocks at the start are the wide and the phone banner", () => {
    const story = storySectionsFromHtml(uae)!;
    expect(story.hero?.wide).toContain("banner-wide");
    expect(story.hero?.phone).toContain("banner-square");
    expect(story.extraHero).toEqual([]);
  });

  it("each other block is a chapter: pictures, heading and text apart, no empty paragraphs left", () => {
    const [first, last] = storySectionsFromHtml(uae)!.chapters;
    expect(first).toEqual({
      imagesHtml: expect.stringContaining("chairman"),
      titleHtml: "SINCE 1974",
      bodyHtml: "<p>The first perfume house.</p>",
    });
    expect(last).toEqual({ imagesHtml: "", titleHtml: "WHO WE ARE", bodyHtml: "<p>Our name is our promise.</p>" });
  });

  it("one banner shows on every screen; text not made of blocks is left as it is (null)", () => {
    const one = storySectionsFromHtml(`<div>${img("only")}</div><div><h4>A</h4><p>B</p></div>`)!;
    expect(one.hero).toEqual({ wide: expect.stringContaining("only"), phone: null });
    expect(storySectionsFromHtml("<p>Our story.</p>")).toBeNull();
    expect(storySectionsFromHtml("<div><p>One block only.</p></div>")).toBeNull();
    expect(storySectionsFromHtml("<div><div><p>a</p></div></div><div><p>b</p></div>")).toBeNull();
  });
});
