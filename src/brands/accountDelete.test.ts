import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Deleting the account is a right of every shopper, not a look a brand may leave out (624: Sapil's
 * profile page had no way to do it). The profile page of every brand opens the shared window.
 */
const SRC = path.resolve(__dirname, "..");
const brands = readdirSync(__dirname, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(path.join(__dirname, entry.name, "brand-ui.ts")))
  .map((entry) => entry.name);

function read(from: string, specifier: string): { file: string; source: string } {
  const base = specifier.startsWith("@/") ? path.join(SRC, specifier.slice(2)) : path.resolve(path.dirname(from), specifier);
  const file = [`${base}.tsx`, `${base}.ts`, path.join(base, "index.ts")].find((candidate) => existsSync(candidate));
  if (!file) throw new Error(`${specifier} not found from ${from}`);
  return { file, source: readFileSync(file, "utf8") };
}

/** The file a source takes `name` from (also when it is passed on under another name). */
function sourceOf(source: string, name: string): string {
  for (const [, names, from] of source.matchAll(/(?:import|export)\s*\{([^}]*)\}\s*from\s*"([^"]+)"/g)) {
    if (names.split(",").some((part) => part.trim().split(/\s+as\s+/).pop() === name)) return from;
  }
  throw new Error(`${name} is not taken from anywhere`);
}

describe("every brand lets the shopper delete the account", () => {
  it("finds the brands", () => {
    expect(brands).toEqual(expect.arrayContaining(["sapil", "swiss-arabian"]));
  });

  it.each(brands)("%s: the profile page draws the way to the shared window", (brand) => {
    const entry = path.join(__dirname, brand, "brand-ui.ts");
    const page = read(entry, sourceOf(readFileSync(entry, "utf8"), "AccountProfilePageView"));
    const drawn = page.source.match(/<(\w*AccountDelete\w*)\b/)?.[1];
    expect(drawn, "no delete section on the profile page").toBeDefined();
    const section = read(page.file, sourceOf(page.source, drawn!));
    expect(section.source).toContain("<AccountDeleteDialog");
    expect(sourceOf(section.source, "AccountDeleteDialog")).toMatch(/AccountDeleteDialog$/);
  });
});
