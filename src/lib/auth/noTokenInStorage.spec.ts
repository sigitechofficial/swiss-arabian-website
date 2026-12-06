// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The shopper's tokens are never kept where a page script can read them (UAE-G369):
 * the refresh token is the website's httpOnly cookie, the access token is in memory
 * (src/lib/auth/token.ts). The old localStorage keys may appear only in token.ts,
 * which moves a session stored by an older version once and deletes the keys.
 */
const SRC = join(process.cwd(), "src");
const OLD_KEYS = /sa_store_(?:access|refresh)_token/;
const ALLOWED = new Set(["lib/auth/token.ts"]);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    if (
      !/\.(?:ts|tsx|js|mjs)$/.test(entry.name) ||
      /\.(?:spec|test)\.tsx?$/.test(entry.name)
    )
      return [];
    return [path];
  });
}

describe("no shopper token in browser storage (UAE-G369)", () => {
  it("only token.ts knows the old localStorage token keys", () => {
    const offenders = sourceFiles(SRC)
      .map((file) => relative(SRC, file).replace(/\\/g, "/"))
      .filter((file) => !ALLOWED.has(file))
      .filter((file) => OLD_KEYS.test(readFileSync(join(SRC, file), "utf8")));
    expect(offenders).toEqual([]);
  });
});
