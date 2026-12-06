import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND_TOKEN_STYLESHEET, rawCssColoursBySrcFile } from "@/test/rawColours";

/**
 * UAE-G455, stylesheets: a brand's colours live in its token stylesheets
 * (`brands/<brand>/theme.css`, `brands/<brand>/root-tokens.css`). Every other stylesheet's raw hex
 * colours are listed in `rawCssColours.baseline.json` and only go down: today that is
 * `app/globals.css`, which still carries Swiss Arabian's light and dark palettes and loads for every
 * brand. Moving that palette into `brands/swiss-arabian/` brings its number to 0 (then remove the line).
 */
const SRC = path.join(__dirname, "..");
const BASELINE = JSON.parse(
  readFileSync(path.join(__dirname, "rawCssColours.baseline.json"), "utf8"),
) as Record<string, number>;

describe("raw colours in stylesheets outside the brand token files only go down (UAE-G455)", () => {
  const current = rawCssColoursBySrcFile(SRC);

  it("no stylesheet has more raw hex colours than its baseline, and a new one has none", () => {
    const over = Object.entries(current)
      .filter(([file, count]) => count > (BASELINE[file] ?? 0))
      .map(([file, count]) => `${file}: ${count} (baseline ${BASELINE[file] ?? 0})`);
    expect(over).toEqual([]);
  });

  it("the baseline is lowered when colours move to a brand's token file", () => {
    const stale = Object.entries(BASELINE)
      .filter(([file, count]) => (current[file] ?? 0) < count)
      .map(([file, count]) => `${file}: baseline ${count}, now ${current[file] ?? 0}`);
    expect(stale).toEqual([]);
  });

  it("only a brand's theme.css and root-tokens.css are token files", () => {
    expect(BRAND_TOKEN_STYLESHEET.test("brands/sapil/theme.css")).toBe(true);
    expect(BRAND_TOKEN_STYLESHEET.test("brands/swiss-arabian/root-tokens.css")).toBe(true);
    expect(BRAND_TOKEN_STYLESHEET.test("app/globals.css")).toBe(false);
    expect(BRAND_TOKEN_STYLESHEET.test("brands/sapil/styles.css")).toBe(false);
    expect(BRAND_TOKEN_STYLESHEET.test("features/x/theme.css")).toBe(false);
  });
});
