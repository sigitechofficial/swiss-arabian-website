import { beforeEach, describe, expect, it, vi } from "vitest";

const apiGet = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/apiClient", () => ({ apiGet }));

import { mapCmsProduct } from "@/features/cms/utils/mapCmsProduct";
import { fetchProductBySlugOutcome, fetchProducts } from "./catalog.service";

beforeEach(() => {
  apiGet.mockReset();
});

/** The backend counted 3 units but decided they cannot be sold here (held, another warehouse). */
const heldStock = { availableQty: "3", hasAvailableInventory: false };

describe("in stock is the server's decision (UAE-G453)", () => {
  it("listing cards follow hasAvailableInventory, not a positive availableQty", async () => {
    apiGet.mockResolvedValue({
      products: [
        {
          productId: "p-oud",
          variantId: "v-oud",
          sku: "OUD",
          slug: "oud",
          name: "Oud",
          priceSummary: { price: "90", currencyCode: "AED", hasValidPrice: true },
          inventorySummary: heldStock,
          isSellable: true,
          isVisible: true,
        },
      ],
      context: { currencyCode: "AED" },
    });
    const { products } = await fetchProducts("UAE", { page: 1 });
    expect(products[0]?.inStock).toBe(false);
  });

  it("the product page follows hasAvailableInventory", async () => {
    apiGet.mockResolvedValue({
      product: { productId: "p-oud", slug: "oud", name: "Oud" },
      variants: [
        {
          variantId: "v-oud",
          sku: "OUD",
          isDefault: true,
          isVisible: true,
          isSellable: true,
          priceSummary: { price: "90", hasValidPrice: true },
          inventorySummary: heldStock,
        },
      ],
      isSellable: true,
      context: { currencyCode: "AED" },
    });
    const { product } = await fetchProductBySlugOutcome("oud", "UAE");
    expect(product?.inStock).toBe(false);
  });

  it("CMS cards follow hasAvailableInventory", () => {
    const product = mapCmsProduct({
      productId: "p-oud",
      variantId: "v-oud",
      slug: "oud",
      name: "Oud",
      priceSummary: { price: "90", currencyCode: "AED", hasValidPrice: true },
      inventorySummary: heldStock,
      isSellable: true,
      isVisible: true,
    } as never);
    expect(product?.inStock).toBe(false);
  });

  it("is in stock when the server says so", () => {
    const product = mapCmsProduct({
      productId: "p-oud",
      slug: "oud",
      name: "Oud",
      priceSummary: { price: "90", currencyCode: "AED", hasValidPrice: true },
      inventorySummary: { availableQty: null, hasAvailableInventory: true },
      isSellable: true,
      isVisible: true,
    } as never);
    expect(product?.inStock).toBe(true);
  });
});
