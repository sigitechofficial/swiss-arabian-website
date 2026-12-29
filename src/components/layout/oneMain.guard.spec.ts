import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** The page frames: each draws the page's one main area. A view inside them is a plain block (UAE-G1484). */
const FRAMES = [
  "src/brands/sapil/components/shell/SapilChrome.tsx",
  "src/brands/sapil/pages/auth/SapilAuthFrame.tsx",
  "src/components/layout/StorefrontShell.tsx",
  "src/components/layout/checkout/CheckoutShell.tsx",
  "src/features/auth/components/AuthShell.tsx",
];

describe("one main area per page", () => {
  it("only a page frame draws <main>", () => {
    const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "src/**/*.tsx"], { encoding: "utf8" })
      .split("\n")
      .filter((file) => file && !/\.(test|spec)\.tsx$/.test(file));
    expect(files.length).toBeGreaterThan(100);
    const drawing = files.filter((file) => /^\s*<main\b|[(>?:]\s*<main\b/m.test(readFileSync(file, "utf8")));
    expect(drawing.sort()).toEqual(FRAMES);
  });
});
