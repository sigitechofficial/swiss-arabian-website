import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * UAE-G838: Swiss Arabian's text sizes come from the type scale in globals.css (text-caption …
 * text-display; nothing under 12px). An arbitrary `text-[13px]` / `text-[0.8rem]` is only allowed
 * for the few display sizes above the scale, and the count only goes down. Sapil (src/brands/sapil)
 * keeps its own kit.
 */
const SRC = path.join(__dirname, "..");
const ARBITRARY = /text-\[([0-9]*\.?[0-9]+)(px|rem)\]/g;
/** The arbitrary sizes left: hero and display headings above the scale (36px+). */
const MAX_ARBITRARY = 6;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return name === "sapil" && dir.endsWith("brands") ? [] : files(full);
    return /\.(ts|tsx)$/.test(name) && !/\.(test|spec)\.tsx?$/.test(name) ? [full] : [];
  });
}

describe("text sizes come from the type scale (UAE-G838)", () => {
  const found = files(SRC).flatMap((file) =>
    [...readFileSync(file, "utf8").matchAll(ARBITRARY)].map((m) => ({
      file: path.relative(SRC, file),
      px: Number(m[1]) * (m[2] === "rem" ? 16 : 1),
      text: m[0],
    })),
  );

  it("no arbitrary size under the scale's largest step", () => {
    expect(found.filter((hit) => hit.px < 42).map((hit) => `${hit.file}: ${hit.text}`)).toEqual([]);
  });

  it("only goes down", () => {
    expect(found.length).toBeLessThanOrEqual(MAX_ARBITRARY);
  });

  // text-micro (10px) is only for the pills on a product photo (QA-38), a card's offer tag (owner, 2026-12-28) and the desktop header's words
  // (menu, Account / Wishlist / Cart, search; 2026-12-18): the owner's choice.
  it("keeps text-micro to the product photo pills and the header", () => {
    const uses = files(SRC).filter((file) => readFileSync(file, "utf8").includes("text-micro"));
    expect(uses.map((file) => path.relative(SRC, file).split(path.sep).join("/")).sort()).toEqual([
      "styles/productCard.ts",
      "styles/siteChrome.ts",
    ]);
  });

  // text-menu (11px) is only the desktop menu items (2026-12-18) and a card's "Best Seller" label
  // (2026-12-28): the owner's choice.
  it("keeps text-menu to the header and the card's label", () => {
    const uses = files(SRC).filter((file) => /\btext-menu\b/.test(readFileSync(file, "utf8")));
    expect(uses.map((file) => path.relative(SRC, file).split(path.sep).join("/"))).toEqual(["styles/productCard.ts", "styles/siteChrome.ts"]);
  });
});
