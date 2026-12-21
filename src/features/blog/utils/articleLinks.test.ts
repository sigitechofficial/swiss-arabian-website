import { describe, expect, it } from "vitest";
import { localizeArticleLinks } from "./articleLinks";

const config = { locales: ["en", "ar"], defaultLocale: "en" } as never;

describe("localizeArticleLinks (G1141)", () => {
  const html = '<p><a href="/products/oud-01">Oud</a> <a href="https://www.instagram.com/x">IG</a> <a href="/collections/heritage?x=1#top">H</a></p>';

  it("keeps links in the page's language", () => {
    expect(localizeArticleLinks(html, "/ar/blog/oud-guide", config)).toBe(
      '<p><a href="/ar/products/oud-01">Oud</a> <a href="https://www.instagram.com/x">IG</a> <a href="/ar/collections/heritage?x=1#top">H</a></p>',
    );
  });

  it("the default language has no prefix", () => {
    expect(localizeArticleLinks(html, "/blog/oud-guide", config)).toBe(html);
  });

  it("a market on the shared address keeps its market segment", () => {
    expect(localizeArticleLinks('<a href="/products/oud-01">Oud</a>', "/~KWT/ar/blog/oud-guide", config)).toBe(
      '<a href="/~KWT/ar/products/oud-01">Oud</a>',
    );
  });
});
