import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A text field's idle edge must be seen (owner, 2026-12-22: "can we try grey or black border for the
 * fields? active state is fine as it is"). The shared field-box drew it in the beige
 * --sa-border-input, 1.6:1 on white; WCAG 1.4.11 asks 3:1 for a control's boundary. field-box reads
 * --field-line, and both Swiss Arabian schemes keep that token readable on their field surface.
 */

const src = path.join(__dirname, "..");
const read = (file: string) => fs.readFileSync(path.join(src, file), "utf8");

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** A token's value inside the CSS block that starts with `selector`. */
function token(css: string, selector: string, name: string): string | undefined {
  const start = css.indexOf(selector);
  if (start < 0) return undefined;
  const block = css.slice(start, css.indexOf("\n}", start));
  return block.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i"))?.[1];
}

describe("a text field's idle edge (both colour schemes)", () => {
  const theme = read("brands/swiss-arabian/theme.css");

  it("field-box draws its idle edge from --field-line", () => {
    const fieldBox = read("app/globals.css").match(/@utility field-box \{[^}]*/)?.[0] ?? "";
    expect(fieldBox).toMatch(/border:\s*1px solid var\(--field-line\)/);
  });

  it("reads 3:1 or more on a white field (light)", () => {
    const edge = token(theme, ":root", "--field-line");
    const surface = token(theme, ":root", "--sa-bg-surface") ?? "#ffffff";
    expect(edge).toBeDefined();
    expect(contrast(edge!, surface)).toBeGreaterThanOrEqual(3);
  });

  it("reads 3:1 or more on the dark surface", () => {
    const edge = token(theme, "html.dark", "--field-line");
    const surface = token(theme, "html.dark", "--sa-bg-surface");
    expect(edge).toBeDefined();
    expect(surface).toBeDefined();
    expect(contrast(edge!, surface!)).toBeGreaterThanOrEqual(3);
  });
});
