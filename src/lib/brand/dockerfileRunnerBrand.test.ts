import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * cache-handler.cjs runs in the server image as plain Node (it is not compiled), and keys every
 * shared cache entry by the brand: web:<BRAND>:<BUILD_ID>:. The brand must therefore be set in
 * the image's runner stage, not only at build time; without it both brands' servers wrote their
 * pages and optimized images under SWISS_ARABIAN (found on Azure dev, 2026-12-18).
 */
describe("website image: the brand reaches the running server", () => {
  const dockerfile = readFileSync(path.resolve(__dirname, "../../../Dockerfile"), "utf8");
  const runner = dockerfile.slice(dockerfile.search(/^FROM\s+\S+\s+AS\s+runner\s*$/im));

  it("has a runner stage", () => {
    expect(runner.length).toBeGreaterThan(0);
    expect(runner).toMatch(/^FROM\s+\S+\s+AS\s+runner/im);
  });

  it("sets NEXT_PUBLIC_STOREFRONT_BRAND_CODE in the runner stage from the build argument", () => {
    expect(runner).toMatch(/^ARG\s+NEXT_PUBLIC_STOREFRONT_BRAND_CODE\s*$/m);
    expect(runner).toMatch(
      /NEXT_PUBLIC_STOREFRONT_BRAND_CODE=\$NEXT_PUBLIC_STOREFRONT_BRAND_CODE/,
    );
  });
});
