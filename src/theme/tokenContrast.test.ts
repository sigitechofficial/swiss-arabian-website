import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * UAE-G372: the Swiss Arabian colour tokens meet WCAG AA. Normal text needs 4.5:1 against every
 * background token it is drawn on; large text (24px, or 18.66px bold) needs 3:1. The values are read
 * from the brand's palette itself (`brands/swiss-arabian/theme.css`: light `:root` and `html.dark`;
 * UAE-G455), so changing a token re-runs the check.
 */

const css = fs.readFileSync(path.join(__dirname, "../brands/swiss-arabian/theme.css"), "utf8");
/** The platform's shared styles: Tailwind's colour names and the focus ring read the palette. */
const host = fs.readFileSync(path.join(__dirname, "../app/globals.css"), "utf8");

function block(selector: RegExp): Record<string, string> {
  const match = css.match(selector);
  if (!match) throw new Error(`no ${selector} block in theme.css`);
  const vars: Record<string, string> = {};
  for (const [, name, value] of match[1].matchAll(/(--[\w-]+):\s*([^;]+);/g)) vars[name] = value.trim();
  return vars;
}

const light = block(/:root\s*\{([\s\S]*?)\n\}/);
const dark = { ...light, ...block(/html\.dark\s*\{([\s\S]*?)\n\}/) };

function resolve(vars: Record<string, string>, name: string, seen = new Set<string>()): string {
  if (seen.has(name)) throw new Error(`${name} refers to itself`);
  const value = vars[name];
  if (!value) throw new Error(`${name} is not defined`);
  const ref = value.match(/^var\((--[\w-]+)\)$/);
  return ref ? resolve(vars, ref[1], new Set([...seen, name])) : value;
}

const channels = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT = ["--sa-text-primary", "--sa-text-secondary", "--sa-text-muted", "--sa-text-link", "--sa-text-gold"];
const BACKGROUNDS = ["--sa-bg-page", "--sa-bg-section-soft", "--sa-bg-surface", "--sa-bg-muted"];
/** Buttons and badges: white text on terra (and its hover). */
const ON_TERRA = ["--sa-action-primary", "--sa-action-primary-hover"];

const themes = { light, dark } as const;

describe("colour tokens meet WCAG AA (UAE-G372)", () => {
  for (const [theme, vars] of Object.entries(themes)) {
    it.each(TEXT.flatMap((text) => BACKGROUNDS.map((bg) => [text, bg] as const)))(
      `${theme}: %s on %s is at least 4.5:1`,
      (text, bg) => {
        expect(contrast(resolve(vars, text), resolve(vars, bg))).toBeGreaterThanOrEqual(4.5);
      },
    );

    it.each(ON_TERRA)(`${theme}: white text on %s is at least 4.5:1`, (bg) => {
      expect(contrast("#ffffff", resolve(vars, bg))).toBeGreaterThanOrEqual(4.5);
    });

    it.each(BACKGROUNDS)(`${theme}: terra as large text on %s is at least 3:1`, (bg) => {
      expect(contrast(resolve(vars, "--sa-action-primary"), resolve(vars, bg))).toBeGreaterThanOrEqual(3);
    });
  }

  it("terra has one source: Tailwind's terra, the focus ring and the brand accent all read it", () => {
    expect(host).toContain("--color-terra: var(--sa-action-primary);");
    expect(host).toMatch(/:root\s*\{[^}]*--sa-border-focus:\s*var\(--sa-action-primary\);/);
    const brand = fs.readFileSync(path.join(__dirname, "../brands/swiss-arabian/root-tokens.css"), "utf8");
    expect(brand).toMatch(/--brand-accent:\s*var\(--sa-action-primary\);/);
  });

  it("small gold text uses the gold text token, never the decorative gold", () => {
    expect(host).toContain("--color-gold-text: var(--sa-text-gold);");
  });
});
