import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchCollectionProducts = vi.hoisted(() => vi.fn());
const fetchProducts = vi.hoisted(() => vi.fn());
const fetchCategoryProducts = vi.hoisted(() => vi.fn());

vi.mock("../api/catalog.service", () => ({
  CATALOG_PAGE_SIZE: 24,
  catalogKeys: { all: ["catalog"] },
  fetchCollectionProducts,
  fetchProducts,
  fetchCategoryProducts,
}));

import { fetchCatalogListing } from "./fetchCatalogListing";

const listing = { items: [], total: 0, facets: {} };

describe("fetchCatalogListing (F53: filters are never dropped)", () => {
  beforeEach(() => {
    fetchCollectionProducts.mockReset();
    fetchProducts.mockReset();
    fetchCategoryProducts.mockReset();
  });

  it("sends the shopper's filters, sort and page", async () => {
    fetchCollectionProducts.mockResolvedValue(listing);
    await fetchCatalogListing(
      { kind: "collection", slug: "traditional-fragrances" },
      "URD1",
      { fragranceFamily: "rose", sort: "price_asc", page: 2 },
    );
    expect(fetchCollectionProducts).toHaveBeenCalledWith(
      "traditional-fragrances",
      "URD1",
      { fragranceFamily: "rose", sort: "price_asc", page: 2, limit: 24 },
      undefined,
    );
  });

  it("a failed request is a failure, and the next request still carries the filters", async () => {
    fetchCollectionProducts.mockRejectedValueOnce(new Error("backend restarting"));
    await expect(
      fetchCatalogListing({ kind: "collection", slug: "trending" }, "URD1", { fragranceFamily: "rose", page: 1 }),
    ).rejects.toThrow("backend restarting");
    expect(fetchCollectionProducts).toHaveBeenCalledTimes(1);

    fetchCollectionProducts.mockResolvedValueOnce(listing);
    await fetchCatalogListing({ kind: "collection", slug: "trending" }, "URD1", { fragranceFamily: "rose", page: 1 });
    expect(fetchCollectionProducts.mock.calls[1][2]).toEqual({ fragranceFamily: "rose", page: 1, limit: 24 });
  });
});
