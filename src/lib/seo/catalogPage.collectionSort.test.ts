import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ collection: vi.fn(), products: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock("react", async (original) => ({ ...(await original<object>()), cache: <T,>(run: T) => run }));
vi.mock("@/features/catalog/api/catalog.service", async (original) => ({
  ...(await original<object>()),
  fetchCollectionBySlugOutcome: api.collection,
  fetchCollectionProducts: api.products,
}));
vi.mock("@/lib/seo/serverMarket", async (original) => ({
  ...(await original<object>()),
  resolveCatalogMarketFor: async () => ({ locale: "en", zoneCode: "UAE", market: {} }),
}));
vi.mock("@/lib/i18n/routeLocale", () => ({ routeLocale: async () => "en" }));
vi.mock("@/features/cms/utils/serverContentTokens", () => ({ fillServerTokens: async (document: unknown) => document }));

import { loadCatalogDocument } from "./catalogPage";

const sorts = () => api.products.mock.calls.map((call) => (call[2] as { sort: string; page: number }).sort);

describe("the products the server renders for a collection", () => {
  beforeEach(() => {
    api.collection.mockReset();
    api.products.mockReset().mockImplementation(async (_slug, _zone, options) => ({ products: [], asked: options }));
  });

  it("loads the highest price first, once, for a collection without its own order", async () => {
    api.collection.mockResolvedValue({ collection: { slug: "oud", opensInOwnOrder: false } });
    await loadCatalogDocument("collection", "oud", 2);
    expect(sorts()).toEqual(["price_desc"]);
  });

  it("gives the page the collection's own order when staff chose that", async () => {
    api.collection.mockResolvedValue({ collection: { slug: "oud", opensInOwnOrder: true } });
    const { listing } = await loadCatalogDocument("collection", "oud", 2);
    expect(listing).toMatchObject({ asked: { page: 2, sort: "featured" } });
  });
});
