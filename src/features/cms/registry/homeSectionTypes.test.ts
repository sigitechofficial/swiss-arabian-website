import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CMS_HOME_SECTION_TYPES } from "./homeSectionTypes";

/** The section types a renderer's `switch` handles, read from its source. */
export function caseLabels(source: string): string[] {
  return [...new Set([...source.matchAll(/case "([A-Z0-9_]+)":/g)].map((m) => m[1]!))].sort();
}

describe("CMS_HOME_SECTION_TYPES", () => {
  it("is exactly what the shared home renderer shows (the site report must not over- or under-promise)", () => {
    const source = readFileSync(join(__dirname, "sectionRegistry.tsx"), "utf8");
    expect([...CMS_HOME_SECTION_TYPES].sort()).toEqual(caseLabels(source));
  });
});
