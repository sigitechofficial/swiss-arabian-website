import { describe, expect, it } from "vitest";
import { readableTitle, splitPolicy } from "./D2PolicySections";

describe("splitPolicy (Design 2 policy text by topic)", () => {
  it("splits at h2 headings and keeps the text before the first one", () => {
    const { intro, parts } = splitPolicy("<p>Intro</p><h2>One</h2><p>a</p><h2>Two</h2><p>b</p>");
    expect(intro).toBe("<p>Intro</p>");
    expect(parts.map((part) => [part.title, part.html])).toEqual([
      ["One", "<p>a</p>"],
      ["Two", "<p>b</p>"],
    ]);
  });

  it("keeps each piece's boxes whole, so no topic is left inside an unclosed box", () => {
    const { intro, parts } = splitPolicy('<div><p>Intro</p><h2>One</h2><div>a</div><h2>Two</h2><p>b</p></div><p>c</p>');
    expect(intro).toBe("<div><p>Intro</p></div>");
    expect(parts.map((part) => part.html)).toEqual(["<div>a</div>", "<p>b</p><p>c</p>"]);
  });

  it("has no opening text when only empty boxes come before the first heading", () => {
    expect(splitPolicy("<div><h2>One</h2><p>a</p></div>").intro).toBe("");
  });

  it("keeps boxes that sit side by side", () => {
    const { intro } = splitPolicy("<div>a</div><h2>One</h2><div>b</div>");
    expect(intro).toBe("<div>a</div>");
  });

  it("uses h3 when the text has no h2", () => {
    expect(splitPolicy("<h3>Cookies</h3><p>x</p>").parts.map((part) => part.title)).toEqual(["Cookies"]);
  });

  it("reads a bold run opening a paragraph as a title when there are no headings (Shopify / Word text)", () => {
    const { intro, parts } = splitPolicy(
      '<p>The website is ours.</p><p class="x"><b>ONLINE STORE TERMS</b><br>By agreeing…</p><p><strong>GOVERNING LAW</strong>UAE law.</p>',
    );
    expect(intro).toBe("<p>The website is ours.</p>");
    expect(parts.map((part) => part.title)).toEqual(["ONLINE STORE TERMS", "GOVERNING LAW"]);
    expect(parts[0].html).toBe('<p class="x">By agreeing…</p>');
  });

  it("leaves text without any title whole", () => {
    expect(splitPolicy("<p>Only text</p>")).toEqual({ intro: "<p>Only text</p>", parts: [] });
  });
});

describe("readableTitle", () => {
  it("shows a title stored in capitals with only its first letter capital", () => {
    expect(readableTitle("ONLINE STORE TERMS", "en")).toBe("Online store terms");
    expect(readableTitle("BANK’S POLICIES AND REGULATIONS", "en")).toBe("Bank’s policies and regulations");
  });

  it("keeps a title written in mixed case, a short one and text without case (Arabic)", () => {
    expect(readableTitle("Cookies and UAE law", "en")).toBe("Cookies and UAE law");
    expect(readableTitle("FAQ", "en")).toBe("FAQ");
    expect(readableTitle("الشروط", "ar")).toBe("الشروط");
  });
});
