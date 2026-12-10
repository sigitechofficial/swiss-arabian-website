import { existsSync, readFileSync } from "node:fs";
import { BRANDS } from "@/lib/brand/registry";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { countRawColours, rawColoursBySrcFile } from "@/test/rawColours";

/**
 * UAE-G455: brand colours have one home, each brand's token stylesheet. Raw hex colours already in
 * TypeScript are listed in `rawColours.baseline.json` and only go down: a file may not gain one, a
 * new file may not have one, and a file that loses some must lower its number in the baseline (so
 * the gain cannot come back). Moving a colour to a token: use `bg-terra`, `text-sapil-ink`,
 * `var(--brand-accent)` or a new token in the brand's stylesheet.
 */
const SRC = path.join(__dirname, "..");
const BASELINE = JSON.parse(
  readFileSync(path.join(__dirname, "rawColours.baseline.json"), "utf8"),
) as Record<string, number>;

describe("raw colours in TypeScript only go down (UAE-G455)", () => {
  const current = rawColoursBySrcFile(SRC);

  it("no file has more raw hex colours than its baseline, and a new file has none", () => {
    const over = Object.entries(current)
      .filter(([file, count]) => count > (BASELINE[file] ?? 0))
      .map(([file, count]) => `${file}: ${count} (baseline ${BASELINE[file] ?? 0})`);
    expect(over).toEqual([]);
  });

  it("the baseline is lowered when colours move to tokens", () => {
    const stale = Object.entries(BASELINE)
      .filter(([file, count]) => (current[file] ?? 0) < count)
      .map(([file, count]) => `${file}: baseline ${count}, now ${current[file] ?? 0}`);
    expect(stale).toEqual([]);
  });

  it("a brand's browser bar and app colours are colours of its own token stylesheet (UAE-G879)", () => {
    const off = Object.values(BRANDS).flatMap((brand) => {
      const folder = path.join(SRC, "brands", brand.themeKey);
      const tokens = ["theme.css", "root-tokens.css"]
        .map((name) => path.join(folder, name))
        .filter((file) => existsSync(file))
        .map((file) => readFileSync(file, "utf8").toLowerCase())
        .join(" ");
      return Object.entries(brand.appColors)
        .filter(([, colour]) => !tokens.includes(colour.toLowerCase()))
        .map(([role, colour]) => `${brand.code} appColors.${role} ${colour}`);
    });
    expect(off).toEqual([]);
  });

  it("counts colour literals, not anchors or entities", () => {
    expect(countRawColours('className="bg-[#b46e57] text-[#FFF]"')).toBe(2);
    expect(countRawColours('color: "#16305c80"')).toBe(1);
    expect(countRawColours('href="#main" "&#039;" "/x#fade" "#reviews"')).toBe(0);
  });
});
