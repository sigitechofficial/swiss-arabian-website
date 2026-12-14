import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SAPIL_HOME_SECTION_TYPES } from "./cmsSections";

describe("SAPIL_HOME_SECTION_TYPES", () => {
  it("is exactly what planHome shows (the site report must not over- or under-promise)", () => {
    const source = readFileSync(join(__dirname, "cmsSections.ts"), "utf8");
    const body = source.slice(source.indexOf("export function planHome("));
    const end = body.indexOf("\n}\n");
    const cases = [...new Set([...body.slice(0, end).matchAll(/case "([A-Z0-9_]+)":/g)].map((m) => m[1]!))].sort();
    expect([...SAPIL_HOME_SECTION_TYPES].sort()).toEqual(cases);
  });
});
