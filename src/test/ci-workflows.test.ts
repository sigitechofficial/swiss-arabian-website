import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * UAE-G385: nothing is deployed without the CI checks, and the checks run on every pull
 * request and on main.
 */
const workflow = (file: string) =>
  readFileSync(path.resolve(__dirname, "../../.github/workflows", file), "utf8");

describe("CI gates (Storefront CI)", () => {
  it("the Azure deploy runs Storefront CI on its commit before it builds", () => {
    const deploy = workflow("deploy-azure-dev.yml");
    expect(deploy).toMatch(/\n  ci:\n(?:    .*\n)*?    uses: \.\/\.github\/workflows\/storefront-ci\.yml\n/);
    expect(deploy).toMatch(/\n  deploy:\n(?:    .*\n)*?    needs: ci\n/);
  });

  it("Storefront CI runs on pull requests, on main, and when the deploy calls it", () => {
    const ci = workflow("storefront-ci\.yml");
    const on = ci.slice(ci.indexOf("\non:"), ci.indexOf("\njobs:"));
    expect(on).toMatch(/\n  pull_request:\n    branches:\n(?:      - .*\n)*?      - main\n/);
    expect(on).toMatch(/\n  push:\n    branches:\n(?:      - .*\n)*?      - main\n/);
    expect(on).toMatch(/\n  workflow_call:/);
  });
});
