import { describe, expect, it } from "vitest";
import { sanitizePageHtml, withoutRepeatedTitle } from "./sanitizePageHtml";

describe("sanitizePageHtml", () => {
  it("keeps headings, lists, tables, images and site links", () => {
    const html =
      '<h2>Returns</h2><ul><li>14 days</li></ul><table><tr><td colspan="2">x</td></tr></table>' +
      '<img src="https://blob/x.png" alt="x"><a href="/pages/contact-us">Contact</a>';
    const out = sanitizePageHtml(html);
    expect(out).toContain("<h2>Returns</h2>");
    expect(out).toContain('<td colspan="2">x</td>');
    expect(out).toContain(
      '<img src="https://blob/x.png" alt="x" loading="lazy" />',
    );
    expect(out).toContain('<a href="/pages/contact-us"');
  });

  it("removes scripts, handlers, styles, forms and unsafe links", () => {
    const out = sanitizePageHtml(
      '<p onclick="x()" style="color:red">Hi</p><script>alert(1)</script><form><input></form>' +
        '<a href="javascript:alert(1)">bad</a><iframe src="https://evil.example"></iframe>',
    );
    expect(out).not.toMatch(
      /script|onclick|style=|<form|<input|javascript:|evil/,
    );
    expect(out).toContain("<p>Hi</p>");
  });

  it("opens other sites in a new tab and keeps YouTube embeds", () => {
    const out = sanitizePageHtml(
      '<a href="https://wa.me/971">WhatsApp</a><iframe src="https://www.youtube.com/embed/abc"></iframe>',
    );
    expect(out).toContain('target="_blank" rel="noopener noreferrer"');
    expect(out).toContain('src="https://www.youtube.com/embed/abc"');
  });

  it("turns a heading 1 into a heading 2 under the page's own title", () => {
    const html = "<h1>Privacy Policy</h1><h2>Data</h2>";
    expect(sanitizePageHtml(html, { demoteH1: true })).toBe(
      "<h2>Privacy Policy</h2><h2>Data</h2>",
    );
    expect(sanitizePageHtml(html)).toContain("<h1>Privacy Policy</h1>");
  });

  it("returns nothing for empty text", () => {
    expect(sanitizePageHtml("  ")).toBe("");
    expect(sanitizePageHtml(null)).toBe("");
  });
});

describe("withoutRepeatedTitle: a body does not repeat the page title shown above it", () => {
  it("drops an opening heading that only repeats the title (imported pages)", () => {
    const html = sanitizePageHtml("<div><h2>Privacy Policy</h2><h3>Information we collect</h3><p>Name.</p></div>");
    expect(withoutRepeatedTitle(html, "Privacy Policy")).toBe("<div><h3>Information we collect</h3><p>Name.</p></div>");
  });

  it("matches as a reader sees it: case, spaces, entities and inline tags aside; any script", () => {
    expect(withoutRepeatedTitle("<h2> <strong>SHIPPING &amp; Delivery</strong> </h2><p>x</p>", "Shipping & delivery")).toBe("<p>x</p>");
    expect(withoutRepeatedTitle("<div><h2>سياسة الخصوصية</h2><p>نص</p></div>", "سياسة الخصوصية")).toBe("<div><p>نص</p></div>");
  });

  it("keeps a heading that says anything else, and one that is not at the start", () => {
    const other = "<div><h2>GET IN TOUCH</h2><p>WhatsApp us.</p></div>";
    expect(withoutRepeatedTitle(other, "Contact us")).toBe(other);
    const later = "<p>Intro.</p><h2>Privacy Policy</h2>";
    expect(withoutRepeatedTitle(later, "Privacy Policy")).toBe(later);
    expect(withoutRepeatedTitle("<h2>Shipping &amp; Delivery</h2>", "Shipping & Delivery Policy")).toBe("<h2>Shipping &amp; Delivery</h2>");
  });

  it("keeps alignment, the named tones and highlight, and nothing else of styles or classes (UAE-G1152)", () => {
    const out = sanitizePageHtml(
      '<p style="text-align: center; color: red">A</p>' +
        '<h2 style="text-align:end">B</h2>' +
        '<p style="text-align: expression(alert(1))">C</p>' +
        '<p><span class="tone-accent evil">D</span> <span class="tone-muted">E</span> <span class="red">F</span> <mark>G</mark></p>',
    );
    expect(out).toContain('<p style="text-align:center">A</p>');
    expect(out).toContain('<h2 style="text-align:end">B</h2>');
    expect(out).toContain("<p>C</p>");
    expect(out).toContain('<span class="tone-accent">D</span>');
    expect(out).toContain('<span class="tone-muted">E</span>');
    expect(out).toContain("<span>F</span>");
    expect(out).toContain("<mark>G</mark>");
    expect(out).not.toContain("color");
  });
});
