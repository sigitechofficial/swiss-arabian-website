import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pdpCrumbs, pdpHero } from "./pdpChrome";

/** The product page's first section stands on the design's sand stage, for Swiss Arabian only. */
describe("product page stage", () => {
  it("is painted from the brand's token", () => {
    expect(pdpHero).toContain("bg-(image:--pdp-stage)");
    const tokens = readFileSync("src/brands/swiss-arabian/root-tokens.css", "utf8");
    expect(tokens.match(/--pdp-stage: radial-gradient/g)).toHaveLength(3);
    expect(tokens).toContain(':root[dir="rtl"]');
  });

  // One area from the header down to the picture on phones (owner, 2026-12-26).
  it("gives a phone's breadcrumb row the colour the picture's ground starts with, edge to edge", () => {
    expect(pdpCrumbs).toContain("max-[767px]:bg-[var(--tile-top,transparent)]");
    expect(pdpCrumbs).toContain("max-[767px]:-mx-[var(--chrome-edge,1rem)]");
    expect(pdpCrumbs).not.toMatch(/(^| )bg-/);
    const tokens = readFileSync("src/brands/swiss-arabian/root-tokens.css", "utf8");
    expect(tokens).toContain("--tile-product: linear-gradient(180deg, var(--tile-top) 0%");
  });
});
