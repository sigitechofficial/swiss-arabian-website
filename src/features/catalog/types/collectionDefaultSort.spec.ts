import { describe, expect, it } from "vitest";
import {
  applyCatalogListingParams,
  COLLECTION_DEFAULT_SORT,
  parseCatalogListingParams,
  sortForAddress,
} from "./catalogFacets";

describe("collection default sort (price, high to low)", () => {
  it("is price high to low", () => {
    expect(COLLECTION_DEFAULT_SORT).toBe("price_desc");
  });

  it("keeps the default out of the address", () => {
    expect(sortForAddress("price_desc", COLLECTION_DEFAULT_SORT)).toBeUndefined();
    expect(sortForAddress("price_asc", COLLECTION_DEFAULT_SORT)).toBe("price_asc");
  });

  it("writes Featured on a collection, and drops it where Featured is already the default", () => {
    expect(sortForAddress("featured", COLLECTION_DEFAULT_SORT)).toBe("featured");
    expect(sortForAddress("featured")).toBeUndefined();
  });

  it("reads ?sort=featured and asks the API for the collection's own order", () => {
    expect(parseCatalogListingParams(new URLSearchParams("sort=featured")).sort).toBe("featured");
    const qs = new URLSearchParams();
    applyCatalogListingParams(qs, { page: 1, sort: "featured" });
    expect(qs.get("sort")).toBe("sort_order");
  });
});
