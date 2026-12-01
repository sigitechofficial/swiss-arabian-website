import { describe, expect, it } from "vitest";
import {
  catalogListingHasActiveFilters,
  catalogListingHref,
  parseCatalogFacets,
  parseCatalogListingParams,
} from "../types/catalogFacets";

describe("parseCatalogFacets", () => {
  it("returns null when facets are omitted", () => {
    expect(parseCatalogFacets(undefined)).toBeNull();
    expect(parseCatalogFacets({})).toBeNull();
  });

  it("parses listing facets and drops empty option codes", () => {
    const facets = parseCatalogFacets({
      price: { min: "110", max: "900", currencyCode: "AED" },
      concentration: [
        { code: "edp", label: "Eau de Parfum", count: 15 },
        { code: "", count: 1 },
      ],
      houseCollection: [],
      featuredNote: [{ code: "oud", label: "Oud", count: 21 }],
    });
    expect(facets?.price).toEqual({
      min: "110",
      max: "900",
      currencyCode: "AED",
    });
    expect(facets?.concentration).toEqual([
      { code: "edp", label: "Eau de Parfum", count: 15 },
    ]);
    expect(facets?.houseCollection).toEqual([]);
    expect(facets?.featuredNote[0]?.code).toBe("oud");
    expect(facets?.fragranceFamily).toEqual([]);
  });

  it("keeps the price range's own currency and never invents one", () => {
    expect(parseCatalogFacets({ price: { min: "2.5", max: "40", currencyCode: "kwd" } })?.price).toEqual({
      min: "2.5",
      max: "40",
      currencyCode: "KWD",
    });
    // No currency on the range: null (the listing then uses the market's), not AED.
    expect(parseCatalogFacets({ price: { min: "20", max: "300" } })?.price?.currencyCode).toBeNull();
  });

  it("reads the market price-edit tier counts and drops bad rows", () => {
    const facets = parseCatalogFacets({
      price: null,
      priceTiers: [{ maxPrice: 50, count: 52 }, { maxPrice: "99", count: "74" }, { maxPrice: "x", count: 1 }],
    });
    expect(facets?.priceTiers).toEqual([
      { maxPrice: 50, count: 52 },
      { maxPrice: 99, count: 74 },
    ]);
    expect(parseCatalogFacets({ price: null })?.priceTiers).toEqual([]);
  });
});

describe("catalog listing query", () => {
  it("parses and serializes filter params", () => {
    const query = parseCatalogListingParams({
      minPrice: "110",
      concentration: "edp",
      page: "2",
      sort: "price_asc",
    });
    expect(query).toEqual({
      page: 2,
      minPrice: "110",
      concentration: "edp",
      sort: "price_asc",
    });
    expect(
      catalogListingHref("/products", query),
    ).toBe("/products?minPrice=110&concentration=edp&sort=price_asc&page=2");
    expect(catalogListingHasActiveFilters(query)).toBe(true);
  });

  it("parses fragranceFamily listing query", () => {
    const query = parseCatalogListingParams({ fragranceFamily: "woody" });
    expect(query.fragranceFamily).toBe("woody");
    expect(catalogListingHref("/products", query)).toBe(
      "/products?fragranceFamily=woody",
    );
    expect(catalogListingHasActiveFilters(query)).toBe(true);
  });

  it("omits defaults from the href", () => {
    expect(catalogListingHref("/products", { page: 1 })).toBe("/products");
  });
});
