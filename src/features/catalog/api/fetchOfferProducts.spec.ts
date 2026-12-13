import { describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";

// O5: the product list of an offer without its own page.
const api = vi.hoisted(() => ({ shopperGet: vi.fn(), apiGet: vi.fn() }));
vi.mock("@/lib/api/apiClient", () => api);

import { fetchOfferProducts } from "./catalog.service";

const offer = { campaignCode: "HOME 50", publicTitle: "Home fragrances 50% off", shortMessage: "On candles and diffusers.", badge: "50% off", endsAt: null };

describe("fetchOfferProducts (O5)", () => {

  it("asks the offer's own listing (with the shopper's sign-in) and keeps its header", async () => {
    api.shopperGet.mockResolvedValue({ items: [], total: 0, page: 2, limit: 24, offer });
    const result = await fetchOfferProducts("HOME 50", "URD1", { sort: "price_asc", page: 2 });
    const url = api.shopperGet.mock.calls[0][0] as string;
    expect(url.startsWith("/storefront/promotions/offers/HOME%2050/products?")).toBe(true);
    expect(url).toContain("zoneCode=URD1");
    expect(url).toContain("sort=price_asc");
    expect(url).toContain("page=2");
    expect(result.offer).toEqual(offer);
    expect(result.offerEnded).toBe(false);
  });

  it("an offer that ended (404) is an answer, not a failure", async () => {
    const gone = new ApiClientError(404, "OFFER_NOT_LISTED");
    api.shopperGet.mockImplementation(() => Promise.reject(gone));
    const result = await fetchOfferProducts("GONE", "URD1", { page: 1 });
    expect(result).toMatchObject({ offerEnded: true, offer: null, products: [] });
  });

  it("an unreachable store is still a failure (Try again)", async () => {
    const down = new ApiClientError(503, "down");
    api.shopperGet.mockImplementation(() => Promise.reject(down));
    await expect(fetchOfferProducts("HOME", "URD1", { page: 1 })).rejects.toThrow();
  });
});
