import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A ch is the width of the font's "0". Swiss Arabian's Arabic face (GE SS) draws a narrow 0, so every
 * max-w-[Nch] limit came out 3.4 times narrower on Arabic pages: the subscriptions hero broke its title
 * one word to a line and the banner cut it off (Abeeha, 2026-12-24). Shared and Swiss Arabian text
 * blocks take max-w-measure-N, one character of the Latin design on every page.
 */

const src = path.join(__dirname, "..");
const read = (file: string) => fs.readFileSync(path.join(src, file), "utf8");

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Sapil's sans carries both scripts, so its own ch is the same in every language.
      if (full === path.join(src, "brands", "sapil") || entry.name === "__snapshots__") return [];
      return sources(full);
    }
    return /\.(ts|tsx)$/.test(entry.name) && !/\.(test|spec)\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

describe("text measure", () => {
  it("shared and Swiss Arabian code sets no line length in ch", () => {
    const offenders = sources(src).filter((file) => /max-w-\[\d+(\.\d+)?ch\]/.test(fs.readFileSync(file, "utf8")));
    expect(offenders.map((file) => path.relative(src, file))).toEqual([]);
  });

  it("the measure is one Latin character on an Arabic page", () => {
    const globals = read("app/globals.css");
    expect(globals).toMatch(/html\[data-script="Arab"\]\s*\{\s*--measure-ch: var\(--brand-arabic-measure, 1ch\);/);
    expect(globals).toContain("max-width: calc(var(--measure-ch, 1ch) * --value(integer));");
    expect(read("brands/swiss-arabian/root-tokens.css")).toContain("--brand-arabic-measure: 0.886em;");
  });

  it("the Arabic face never draws the digits or the marks inside numbers: GE SS writes 0-9 as Eastern Arabic shapes", () => {
    const faces = read("app/globals.css").match(/@font-face\s*\{[^}]*font-family: "GE SS";[^}]*\}/g) ?? [];
    expect(faces.length).toBeGreaterThan(0);
    for (const face of faces) expect(face).toContain("unicode-range: U+0000-0024, U+0026-002A, U+002D, U+003B-10FFFF;");
  });

  it("the hero's words stay on the photo's dark side on a right-to-left page", () => {
    expect(read("styles/landingChrome.ts")).toContain('heroWords = "min-[701px]:w-fit min-[701px]:max-w-full min-[701px]:rtl:ms-auto"');
    expect(read("features/home/components/landing/LandingHero.tsx")).toContain("<div className={heroWords}>");
  });
});
