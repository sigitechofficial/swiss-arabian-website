import { beforeEach, describe, expect, it, vi } from "vitest";

const apiGet = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/apiClient", () => ({ apiGet }));

import { fetchProductBySlugOutcome, fetchProducts } from "./catalog.service";

beforeEach(() => {
  apiGet.mockReset();
});

const variant = {
  variantId: "v-blue",
  sku: "JFBU001401",
  isDefault: true,
  isVisible: true,
  isSellable: true,
  priceSummary: { price: "120", hasValidPrice: true },
  inventorySummary: { availableQty: "5", hasAvailableInventory: true },
};

/**
 * UAE-G714: a product without a description showed "Product details will appear once the
 * catalog is fully refreshed." to shoppers. Its description is now empty, so the product
 * page leaves the Story tab out (as Shopify shows nothing).
 */
describe("a product without a description", () => {
  it("the product page gets no text in its place", async () => {
    apiGet.mockResolvedValue({
      product: { productId: "p-blue", slug: "jannet-el-firdaus-blue", name: "Jannet El Firdaus Blue", description: "<p></p>" },
      variants: [variant],
      isSellable: true,
      context: { currencyCode: "AED" },
    });
    const { product } = await fetchProductBySlugOutcome("jannet-el-firdaus-blue", "UAE");
    expect(product?.description).toBe("");
    expect(JSON.stringify(product)).not.toContain("fully refreshed");
  });

  it("listing cards get no text in its place", async () => {
    apiGet.mockResolvedValue({
      products: [
        {
          productId: "p-blue",
          slug: "jannet-el-firdaus-blue",
          name: "Jannet El Firdaus Blue",
          ...variant,
          isVisible: true,
        },
      ],
      context: { currencyCode: "AED" },
    });
    const { products } = await fetchProducts("UAE", { page: 1 });
    expect(products[0]?.description).toBe("");
  });
});
