import { beforeEach, describe, expect, it, vi } from "vitest";

const shopperGet = vi.fn();
vi.mock("@/lib/api/apiClient", () => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  shopperGet: (...args: unknown[]) => shopperGet(...args),
  shopperPost: vi.fn(),
}));
vi.mock("@/features/cart/api/cart.service", () => ({
  // The market as the page context had it before it resolved: none.
  storefrontCartQuery: ({ cartId }: { cartId: string | null }) =>
    new URLSearchParams(cartId ? { languageCode: "en", cartId } : { languageCode: "en" }),
}));

import { fetchOfferSpendProgress } from "./promotions.service";

describe("spend-goal progress is asked in the page's market (UAE-G934)", () => {
  beforeEach(() => shopperGet.mockReset().mockResolvedValue([]));

  it("sends the market the page resolved, with the line and the bag", async () => {
    await fetchOfferSpendProgress({ sku: "SA-1", quantity: 2, cartId: "cart-1", zoneCode: "KWT" });
    const url = new URL(String(shopperGet.mock.calls[0]?.[0]), "https://x.test");
    expect(url.pathname).toBe("/storefront/promotions/spend-progress");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      languageCode: "en",
      cartId: "cart-1",
      zoneCode: "KWT",
      sku: "SA-1",
      quantity: "2",
    });
  });
});
