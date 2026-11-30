import { beforeEach, describe, expect, it, vi } from "vitest";

const apiGet = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/apiClient", () => ({ apiGet }));

import { fetchProductBySlugOutcome, fetchProducts } from "./catalog.service";

beforeEach(() => {
  apiGet.mockReset();
});

function card(slug: string, priceSummary: Record<string, unknown> | null) {
  return {
    productId: `p-${slug}`,
    variantId: `v-${slug}`,
    sku: slug.toUpperCase(),
    slug,
    name: slug,
    priceSummary,
    isSellable: true,
    isVisible: true,
  };
}

describe("catalogue prices carry the market's currency (read once, where data enters)", () => {
  it("keeps each product's own currency in Kuwait", async () => {
    apiGet.mockResolvedValue({
      products: [card("oud", { price: "10.120", currencyCode: "KWD", hasValidPrice: true })],
      context: { currencyCode: "KWD" },
    });
    const { products } = await fetchProducts("KWT", { page: 1 });
    expect(products[0]).toMatchObject({ price: 10.12, currency: "KWD", isSellable: true });
  });

  it("uses the response's market currency for a product whose summary names none (Qatar)", async () => {
    apiGet.mockResolvedValue({
      products: [card("musk", { price: "95", hasValidPrice: true })],
      context: { currencyCode: "QAR" },
    });
    const { products } = await fetchProducts("QAT", { page: 1 });
    expect(products[0]).toMatchObject({ price: 95, currency: "QAR" });
  });

  it("shows no price — and nothing in AED — when no currency is known", async () => {
    apiGet.mockResolvedValue({
      products: [card("amber", { price: "95", hasValidPrice: true })],
    });
    const { products } = await fetchProducts("QAT", { page: 1 });
    expect(products[0]).toMatchObject({ price: null, currency: null, isSellable: false });
  });

  it("reads the product page's currency from its variant or the response's market", async () => {
    apiGet.mockResolvedValue({
      product: { productId: "p-oud", slug: "oud", name: "Oud" },
      variants: [
        {
          variantId: "v-oud",
          sku: "OUD",
          isDefault: true,
          isVisible: true,
          isSellable: true,
          priceSummary: { price: "12.500", hasValidPrice: true },
        },
      ],
      isSellable: true,
      context: { currencyCode: "KWD" },
    });
    const { product } = await fetchProductBySlugOutcome("oud", "KWT");
    expect(product).toMatchObject({ price: 12.5, currency: "KWD" });
  });
});
