import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BRANDS } from "@/lib/brand/registry";

/**
 * UAE-G1265: shared shop wording never names a brand: it is shown on every brand's website (found
 * 2026-12-21: the Sapil Payments page said "Swiss Arabian never stores your full card number").
 * The shop's name comes from `{brand}` (every translator fills it with the page's brand); a
 * brand's own voice lives in its configuration or its own message files, and those never name
 * another brand. The names are read from the brand registry, every language of each.
 */
const root = path.resolve(__dirname, "../../..");

const brandNames = Object.values(BRANDS).map((brand) => ({
  code: brand.code,
  themeKey: brand.themeKey,
  names: [...new Set([...Object.values(brand.name), ...Object.values(brand.siteName)])],
}));

function texts(value: unknown, at = ""): Array<{ key: string; text: string }> {
  if (typeof value === "string") return [{ key: at, text: value }];
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, inner]) => texts(inner, at ? `${at}.${key}` : key));
  }
  return [];
}

function jsonFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? jsonFiles(full) : name.endsWith(".json") ? [full] : [];
  });
}

function naming(file: string, names: string[]) {
  const data = JSON.parse(readFileSync(file, "utf8")) as unknown;
  return texts(data)
    .filter(({ key }) => key !== "$comment")
    .flatMap(({ key, text }) =>
      names.filter((name) => text.includes(name)).map((name) => `${path.relative(root, file)} › ${key}: "${name}"`),
    );
}

describe("no brand name in shared shop wording", () => {
  it("knows at least two brands, each with names", () => {
    expect(brandNames.length).toBeGreaterThan(1);
    for (const brand of brandNames) expect(brand.names.length).toBeGreaterThan(0);
  });

  it("shared message files (every language) name no brand", () => {
    const all = brandNames.flatMap((brand) => brand.names);
    const shared = readdirSync(path.join(root, "src/messages"))
      .filter((name) => name.endsWith(".json"))
      .map((name) => path.join(root, "src/messages", name));
    expect(shared.flatMap((file) => naming(file, all))).toEqual([]);
  });

  it("a brand's own message files never name another brand", () => {
    const found: string[] = [];
    for (const brand of brandNames) {
      const dir = path.join(root, "src/brands", brand.themeKey, "i18n", "messages");
      let files: string[] = [];
      try {
        files = jsonFiles(dir);
      } catch {
        continue;
      }
      const others = brandNames.filter((other) => other.code !== brand.code).flatMap((other) => other.names);
      found.push(...files.flatMap((file) => naming(file, others)));
    }
    expect(found).toEqual([]);
  });
});
