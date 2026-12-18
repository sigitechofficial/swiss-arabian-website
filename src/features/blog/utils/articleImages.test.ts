import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/images/remoteImagePatterns", () => ({
  isOptimizableImageSrc: (src: string) => src.includes("blob.core.windows.net"),
}));

import { responsiveArticleHtml } from "./articleImages";

describe("article body pictures (G935)", () => {
  it("our own pictures get sizes for each screen and load lazily after the first", () => {
    const html = responsiveArticleHtml(
      '<p><img src="https://x.blob.core.windows.net/a.jpg" alt="A"></p><img alt="B" src="https://x.blob.core.windows.net/b.jpg">',
    );
    const [first, second] = html.split("<img").slice(1);
    expect(first).toContain('loading="eager"');
    expect(first).toContain("srcset=");
    expect(first).toContain("w=640");
    expect(first).toContain('sizes="(max-width: 768px) 100vw, 720px"');
    expect(first).toContain('alt="A"');
    expect(second).toContain('loading="lazy"');
    expect(second).toContain('alt="B"');
  });

  it("a picture on another site keeps its address but loads lazily", () => {
    const html = responsiveArticleHtml('<img src="https://old.example/a.jpg" alt="">' + '<img src="https://old.example/b.jpg" loading="eager">');
    expect(html).toContain('src="https://old.example/a.jpg"');
    expect(html).not.toContain("srcset");
    expect(html.split("<img")[2]).toContain('loading="lazy"');
  });
});
