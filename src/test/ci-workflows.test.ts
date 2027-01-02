import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * UAE-G385: GitHub deploys nothing without the CI checks. At a push or pull request they do not run
 * there: they run on our own machine, once a night (owner, 2 January 2027).
 */
const workflow = (file: string) =>
  readFileSync(path.resolve(__dirname, "../../.github/workflows", file), "utf8");

describe("CI gates (Storefront CI)", () => {
  it("the Azure deploy runs Storefront CI on its commit before it builds", () => {
    const deploy = workflow("deploy-azure-dev.yml");
    expect(deploy).toMatch(/\n  ci:\n(?:    .*\n)*?    uses: \.\/\.github\/workflows\/storefront-ci\.yml\n/);
    expect(deploy).toMatch(/\n  deploy:\n(?:    .*\n)*?    needs: ci\n/);
  });

  it("Storefront CI runs when the deploy calls it or by hand, never at a push or pull request", () => {
    const ci = workflow("storefront-ci\.yml");
    const on = ci.slice(ci.indexOf("\non:"), ci.indexOf("\njobs:"));
    expect(on).not.toMatch(/\n  (push|pull_request|schedule):/);
    expect(on).toMatch(/\n  workflow_dispatch:/);
    expect(on).toMatch(/\n  workflow_call:/);
  });
});
