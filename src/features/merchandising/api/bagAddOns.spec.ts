import { beforeEach, describe, expect, it, vi } from "vitest";

const apiGet = vi.fn();
vi.mock("@/lib/api/apiClient", () => ({ apiGet: (...args: unknown[]) => apiGet(...args) }));
vi.mock("@/lib/storefront/context", () => ({ storefrontContextQuery: () => "zoneCode=URD1&languageCode=ar" }));

import { fetchBagAddOns } from "./merch.service";
import { railSourceOf } from "../hooks/useBagAddOns";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";

describe("fetchBagAddOns (QA-70)", () => {
  beforeEach(() => apiGet.mockReset());

  it("asks for the bag's rail with its products, subtotal and free-delivery gap", async () => {
    apiGet.mockResolvedValue({ available: true, products: [{ productId: "p1", railSource: "pinned" }] });
    const view = await fetchBagAddOns({ placement: "checkout", productIds: ["a", "b"], bagSubtotal: 450, freeDeliveryRemaining: "50.00" });
    const url = String(apiGet.mock.calls[0][0]);
    expect(url.startsWith("/storefront/bag-add-ons?")).toBe(true);
    const qs = new URLSearchParams(url.split("?")[1]);
    expect(qs.get("zoneCode")).toBe("URD1");
    expect(qs.get("languageCode")).toBe("ar");
    expect(qs.get("placement")).toBe("checkout");
    expect(qs.get("productIds")).toBe("a,b");
    expect(qs.get("bagSubtotal")).toBe("450");
    expect(qs.get("freeDeliveryRemaining")).toBe("50.00");
    expect(view.products).toHaveLength(1);
  });

  it("sends the products another list shows, sorted, so the same set is the same request", async () => {
    apiGet.mockResolvedValue({ available: true, products: [] });
    await fetchBagAddOns({ placement: "checkout", productIds: ["a"], excludeProductIds: ["z", "m"], bagSubtotal: null, freeDeliveryRemaining: null });
    const qs = new URLSearchParams(String(apiGet.mock.calls[0][0]).split("?")[1]);
    expect(qs.get("excludeProductIds")).toBe("m,z");
  });

  it("leaves out an empty bag's subtotal and a closed gap", async () => {
    apiGet.mockResolvedValue({ available: false, products: null });
    const view = await fetchBagAddOns({ placement: "checkout", productIds: [], bagSubtotal: null, freeDeliveryRemaining: "0" });
    const qs = new URLSearchParams(String(apiGet.mock.calls[0][0]).split("?")[1]);
    expect(qs.has("productIds")).toBe(false);
    expect(qs.has("bagSubtotal")).toBe(false);
    expect(qs.has("freeDeliveryRemaining")).toBe(false);
    expect(view.products).toEqual([]);
  });

  it("reads a card's rail source; any other product has none", () => {
    expect(railSourceOf({ railSource: "together" } as unknown as CatalogProduct)).toBe("together");
    expect(railSourceOf({ railSource: "other" } as unknown as CatalogProduct)).toBeNull();
    expect(railSourceOf({} as CatalogProduct)).toBeNull();
  });
});
