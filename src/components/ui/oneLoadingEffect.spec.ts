import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(process.cwd(), "src");
/** Where the one shimmer is defined, and the band over an amount that is being worked out. */
const HOMES = ["components/ui/BusyContent.tsx"];

/**
 * Owner, 2026-12-23: "why are we have multiple kind of shimmers?" Four hand-written gradients and a
 * pulse stood side by side. Content on its way uses `loading-shape` (app/globals.css; each brand
 * sets its two colours), a busy button its turning ring (`BusyRing`).
 */
describe("one loading effect", () => {
  it("no file writes its own shimmer or pulse", () => {
    const own = readdirSync(SRC, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file) && !/\.(test|spec)\.tsx?$/.test(file))
      .map((file) => relative(SRC, join(SRC, file)).replaceAll("\\", "/"))
      .filter((file) => !HOMES.includes(file))
      .filter((file) => /animate-pulse|animate-mega-shimmer/.test(readFileSync(join(SRC, file), "utf8")));
    expect(own).toEqual([]);
  });
});
