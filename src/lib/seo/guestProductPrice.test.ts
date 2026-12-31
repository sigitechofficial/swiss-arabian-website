import { beforeEach, describe, expect, it, vi } from "vitest";
import { guestProductPrice } from "./guestProductPrice";

const apiGet = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/apiClient", () => ({ apiGet }));

const oud = { id: "p1", price: 250 };
const market = { zoneCode: "URD1", languageCode: "en" };
const offers = (promoPrice: string | null) => ({
  productPromoPrices: [{ productId: "p1", price: "250.00", promoPrice, campaignCode: "SALE" }],
});

describe("the price search engines read (BUG-046)", () => {
  beforeEach(() => {
    apiGet.mockReset();
  });

  it("is the offer price the page shows", async () => {
    apiGet.mockResolvedValue(offers("220.00"));
    expect(await guestProductPrice(oud, market)).toBe(220);
    const [path, options] = apiGet.mock.calls[0];
    expect(path).toMatch(/^\/storefront\/promotions\/discovery\?.*zoneCode=URD1.*productIds=p1/);
    expect(options.skipAuth).toBe(true);
  });

  it("is the product's price without an offer, with one above it, or when offers cannot be read", async () => {
    apiGet.mockResolvedValue(offers(null));
    expect(await guestProductPrice(oud, market)).toBe(250);
    apiGet.mockResolvedValue(offers("260.00"));
    expect(await guestProductPrice(oud, market)).toBe(250);
    apiGet.mockImplementation(async () => {
      throw new Error("down");
    });
    expect(await guestProductPrice(oud, market)).toBe(250);
  });

  it("asks nothing for a product without a price", async () => {
    expect(await guestProductPrice({ id: "p1", price: null }, market)).toBeNull();
    expect(await guestProductPrice(null, market)).toBeNull();
    expect(apiGet).not.toHaveBeenCalled();
  });
});
