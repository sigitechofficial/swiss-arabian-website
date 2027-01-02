import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = fs.readFileSync(path.join(__dirname, "theme.css"), "utf8");

/** v9 :root tokens (assets/sapil-v9.css), name → value. */
const V9: Record<string, string> = {
  // Brand guidelines (2026-12-30): white, black and beige #fff6ef.
  paper: "#ffffff", sand: "#fff6ef", card: "#ffffff", beige: "#fff6ef", ink: "#1e1b18", "ink-2": "#4a443d",
  muted: "#6f665b" /* v9 #7a7166, darkened for contrast (see below) */, line: "#e4ddd2", "line-2": "#d6cdc0",
  accent: "#000000" /* black like the logo, not blue (owner 2026-12-29) */, "accent-2": "#2b2b2b", "accent-soft": "#ececec",
  ok: "#1f7a4d", "ok-2": "#2bb58a", "ok-soft": "#d9f2e6", star: "#b8790f", rose: "#a8476f",
  "rose-2": "#f2a7c4", sale: "#9a3b2a", "on-dark": "#cfc8bd",
  r: "16px", "r-sm": "10px", wrap: "1440px",
  // v9 had 24px; the owner set at least 5% of the screen each side (2027-01-01).
  gut: "max(24px, 5vw)",
};

/** The nine v1 pastels are all the beige (owner 2027-01-02: every v1 page as the v1 landing page, white and beige). */
const PASTELS = ["p-pink", "p-peach", "p-butter", "p-mint", "p-sky", "p-lilac", "p-sand", "p-sage", "p-lime"];

describe("Sapil theme tokens", () => {
  it.each(PASTELS)("--sapil-%s is the beige", (name) => {
    expect(css).toMatch(new RegExp(`--sapil-${name}:\\s*var\\(--sapil-beige\\);`));
  });

  it.each(Object.entries(V9))("--sapil-%s matches v9", (name, value) => {
    const literal = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    expect(css).toMatch(new RegExp(`--sapil-${name}:\\s*${literal};`));
  });

  it("keeps muted text at WCAG AA (4.5:1) on paper, sand and every pastel (the beige)", () => {
    const lum = (hex: string) => {
      const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    // The pastels are the beige (sand), so paper and sand cover them.
    for (const bg of ["paper", "sand", "card"])
      expect(ratio(V9.muted, V9[bg]), bg).toBeGreaterThanOrEqual(4.5);
  });

  it("scopes raw tokens to [data-brand=sapil], never :root", () => {
    expect(css).toContain('[data-brand="sapil"] {');
    expect(css).not.toMatch(/(^|\n)\s*:root\s*\{/);
  });

  it("maps every colour into Tailwind with a sapil- prefix (inline theme)", () => {
    expect(css).toContain("@theme inline {");
    for (const name of [...PASTELS, ...Object.keys(V9).filter((n) => ["ink", "accent", "paper"].includes(n))])
      expect(css).toContain(`--color-sapil-${name}: var(--sapil-${name});`);
  });

  it("has the desktop-down breakpoints, largest first", () => {
    const order = [...css.matchAll(/@custom-variant max-(\d+) \{\s*@media \(max-width: (\d+)px\)/g)].map((m) => +m[2]);
    expect(order).toEqual([1280, 1100, 900, 760, 749, 600, 480]);
  });

  it("scopes the breakpoint variants to a Sapil subtree (beats the host's re-emitted base utilities)", () => {
    const scoped = css.match(/&:is\(\[data-brand="sapil"\] \*\) \{\s*@slot;/g) ?? [];
    // 7 width breakpoints + the 2 screen-height ones (short, low).
    expect(scoped).toHaveLength(9);
  });

  it("has the short-screen variants, wide screens only (phones keep their own layout)", () => {
    expect(css).toMatch(/@custom-variant short \{\s*@media \(max-height: 720px\) and \(min-width: 901px\)/);
    expect(css).toMatch(/@custom-variant low \{\s*@media \(max-height: 560px\) and \(min-width: 901px\)/);
  });

  it("fits the hero and the product pictures to the screen under the measured header", () => {
    expect(css).toContain("--sapil-fit-h: calc(100svh - var(--sapil-sticky-h, 77px) - var(--sapil-pinned-h, 0px));");
    expect(css).toContain("--sapil-hero-h: clamp(400px, calc(100svh - var(--sapil-top-h, 118px)), 880px);");
    expect(css).toContain("--sapil-card-img-max: max(240px, calc(var(--sapil-fit-h) - 216px));");
  });

  it("defines the eight keyframes, prefixed", () => {
    for (const k of ["bump", "dprog", "rise", "swing", "tick", "prog", "pop", "ship-shine"]) {
      expect(css).toContain(`@keyframes sapil-${k} {`);
      expect(css).toContain(`--animate-sapil-${k}:`);
    }
  });
});
