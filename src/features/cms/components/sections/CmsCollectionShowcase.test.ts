import { describe, expect, it } from "vitest";
import { collectionTileHref } from "./CmsCollectionShowcase";

/**
 * UAE-G538: a tile's typed path went to the page unchecked (a "//other.site" or "javascript:"
 * address became the tile's link) and a bad one hid the tile's typed link.
 */
describe("collectionTileHref", () => {
  const ctx = { collectionSlugs: { "c-oud": "oud" } };

  it("keeps a path on this website", () => {
    expect(collectionTileHref({ href: " /collections/for-him " }, ctx)).toBe(
      "/collections/for-him",
    );
  });

  it("never lets a typed path leave the website, and gives no address instead of the collections list (C63)", () => {
    for (const href of [
      "//evil.example",
      "javascript:alert(1)",
      "https://evil.example",
      "collections",
    ]) {
      expect(collectionTileHref({ href }, ctx)).toBeNull();
    }
    // A link to a collection this market does not show: the backend sent it as NONE.
    expect(collectionTileHref({ link: { type: "NONE" } }, ctx)).toBeNull();
  });

  it("then the typed link", () => {
    expect(
      collectionTileHref(
        {
          href: "//evil.example",
          link: { type: "INTERNAL_PATH", url: "/pages/oud" },
        },
        ctx,
      ),
    ).toBe("/pages/oud");
    expect(
      collectionTileHref(
        { link: { type: "COLLECTION", referenceId: "c-oud" } },
        ctx,
      ),
    ).toBe("/collections/oud");
  });
});
