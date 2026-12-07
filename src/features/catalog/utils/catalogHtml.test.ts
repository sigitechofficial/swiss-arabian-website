import { describe, expect, it } from "vitest";
import { sanitizeCatalogHtml } from "./catalogHtml";

describe("sanitizeCatalogHtml (UAE-G357)", () => {
  it("keeps paragraphs, lists and emphasis", () => {
    expect(
      sanitizeCatalogHtml('<p dir="rtl">Oud <strong>rich</strong></p><ul><li>a</li></ul>'),
    ).toBe('<p dir="rtl">Oud <strong>rich</strong></p><ul><li>a</li></ul>');
  });

  it("removes handlers written without whitespace before them", () => {
    const out = sanitizeCatalogHtml('<span/onmouseover="alert(1)">x</span>');
    expect(out).not.toMatch(/onmouseover|alert/);
    expect(out).toContain("x");
  });

  it("removes style overlays, links, images and scripts", () => {
    const out = sanitizeCatalogHtml(
      '<p style="position:fixed;inset:0">a</p><a href="https://evil.example">b</a>' +
        '<img src=x onerror=alert(1)><script>alert(2)</script><svg><g onload=alert(3)></g></svg>',
    );
    expect(out).not.toMatch(/style=|href|<img|onerror|<script|alert|<svg|onload/);
    expect(out).toContain("<p>a</p>");
    expect(out).toContain("b");
  });

  it("removes handlers split by a newline or slash in the attribute list", () => {
    const out = sanitizeCatalogHtml('<p\nonclick="x()">a</p><b/onfocus=x() tabindex=0>c</b>');
    expect(out).toBe("<p>a</p><b>c</b>");
  });

  it("returns an empty string for empty input", () => {
    expect(sanitizeCatalogHtml("  ")).toBe("");
    expect(sanitizeCatalogHtml(null)).toBe("");
  });
});
