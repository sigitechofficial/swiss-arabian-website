import type { BrandConfig } from "./types";

/**
 * A brand's config, read-only. Its values are checked by the tests and by `npm run check:brand`
 * before a build (`brandConfigIssues`), so a malformed brand file never ships.
 */
export function defineBrand(config: BrandConfig): BrandConfig {
  return Object.freeze(config);
}
