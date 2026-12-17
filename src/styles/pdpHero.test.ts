import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pdpHero } from "./pdpChrome";

/** The product page's first section stands on the design's sand stage, for Swiss Arabian only. */
describe("product page stage", () => {
  it("is painted from the brand's token", () => {
    expect(pdpHero).toContain("bg-(image:--pdp-stage)");
    const tokens = readFileSync("src/brands/swiss-arabian/root-tokens.css", "utf8");
    expect(tokens.match(/--pdp-stage: radial-gradient/g)).toHaveLength(3);
    expect(tokens).toContain(':root[dir="rtl"]');
  });
});
