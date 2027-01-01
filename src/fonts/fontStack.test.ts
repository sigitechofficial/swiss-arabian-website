import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { fontFamilies, fontFamiliesWithStandIn } from "./fontStack";

const font = (fontFamily: string) => ({ style: { fontFamily } });
const latin = font("'latin', 'latin Fallback'");
const latinExt = font("'latinExt', 'latinExt Fallback'");

describe("font stacks", () => {
  it("keeps the real families only: a fallback before the second file would take its letters", () => {
    expect(fontFamilies(latin, latinExt)).toBe("'latin', 'latinExt'");
  });

  it("puts our own stand-in after every real family, never next/font's", () => {
    expect(fontFamiliesWithStandIn("Mine", latin, latinExt)).toBe(`'latin', 'latinExt', "Mine"`);
  });
});

const SRC = path.resolve(__dirname, "..");
const sheets = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".css"));
const faces = sheets.flatMap((file) =>
  [...readFileSync(path.join(SRC, file), "utf8").matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, rules]) => ({
    family: /font-family:\s*"([^"]+)"/.exec(rules)?.[1] ?? "",
    local: /src:\s*local\(/.test(rules),
    range: /unicode-range:([^;]*)/.exec(rules)?.[1] ?? "",
  })),
);
const standIns = faces.filter(({ local }) => local);
const has = (range: string, letter: string) =>
  [...range.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/gi)].some(([, from, to]) => {
    const code = letter.codePointAt(0)!;
    return code >= parseInt(from, 16) && code <= parseInt(to ?? from, 16);
  });

describe("stand-ins from the visitor's own computer", () => {
  it("are found, the reading font's too", () => {
    expect(standIns.map(({ family }) => family)).toEqual(["Benton Sans Wide Fallback", "Outfit Latin Stand-in"]);
    expect(readFileSync(path.join(SRC, "fonts/readingFont.ts"), "utf8")).toContain(`"Outfit Latin Stand-in"`);
  });

  it.each(standIns)("$family holds the place of Latin text", ({ range }) => {
    // One letter at a time, so that a failure names it.
    for (const letter of "Aaz09 .,!?&%-–—’“”…éçÉğłşžạ€£₹™") expect([letter, has(range, letter)]).toEqual([letter, true]);
  });

  it.each(standIns)("$family leaves every other script to the font made for it", ({ range }) => {
    // Arabic (letters, Persian and Urdu ones, digits, joined forms), Hebrew, Greek, Cyrillic, Armenian, Hindi, Thai,
    // Georgian, Japanese, Chinese, Korean; and the mark that parts two letters inside a Persian word.
    for (const letter of "مپٹ٣ﷺﻻאΩжԱहกაあ中한\u200c") expect([letter, has(range, letter)]).toEqual([letter, false]);
  });
});
