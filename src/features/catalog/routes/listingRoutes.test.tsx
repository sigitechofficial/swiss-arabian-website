import { beforeEach, describe, expect, it, vi } from "vitest";

/** UAE-G366: page 2+ of a listing has its own alternates and does not exist past the last page. */
const state = vi.hoisted(() => ({
  listing: null as null | { products: unknown[]; pagination: { page: number; limit: number; total: number; totalPages: number }; facets: null },
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  permanentRedirect: vi.fn(),
}));
vi.mock("@/lib/i18n/serverLocaleConfig", () => ({
  serverLocaleConfig: async () => ({ locales: ["en", "ar"], defaultLocale: "en" }),
}));
vi.mock("@/lib/i18n/routeLocale", () => ({
  routeTranslator: async () => ({ locale: "ar", t: (key: string) => key }),
}));
vi.mock("@/lib/seo/pageSeo", () => ({
  pageMetadata: async () => ({
    title: "All",
    // What page 1 gets: its own language and market alternates.
    alternates: { canonical: "/ar/products", languages: { "en-AE": "/products", "en-SA": "https://ksa.example.com/products" } },
  }),
  applySeoOverrides: (metadata: unknown) => metadata,
  loadPublishedPageSeo: async () => ({ seo: null }),
  pageJsonLd: vi.fn(),
}));
vi.mock("@/lib/seo/catalogPage", () => ({
  loadServerListing: async () => ({ listing: state.listing, zoneCode: "URD1" }),
  loadCatalogDocument: vi.fn(),
  catalogMetadata: vi.fn(),
  canonicalCatalogPath: vi.fn(),
}));

import { productsMetadata, ProductsListing } from "./listingRoutes";

const listing = (totalPages: number) => ({
  products: [],
  pagination: { page: 2, limit: 24, total: totalPages * 24, totalPages },
  facets: null,
});

beforeEach(() => {
  state.listing = listing(3);
});

describe("paginated listing metadata (UAE-G366)", () => {
  it("gives page 2 its own canonical and the same page in each language, no other market", async () => {
    const metadata = await productsMetadata(2);
    expect(metadata.alternates?.canonical).toBe("/ar/products?page=2");
    expect(metadata.alternates?.languages).toEqual({
      en: "/products?page=2",
      ar: "/ar/products?page=2",
      "x-default": "/products?page=2",
    });
  });

  it("is a 404 past the last page", async () => {
    state.listing = listing(2);
    await expect(productsMetadata(3)).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(ProductsListing({ page: 3 })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("fails instead of publishing page N when the listing cannot be read", async () => {
    state.listing = null;
    await expect(ProductsListing({ page: 2 })).rejects.toThrow("could not be loaded");
  });
});
