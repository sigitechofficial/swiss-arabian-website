import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";
import { useCartStore } from "@/stores/useCartStore";
import type { ApiCart } from "../types/cart";
import { getStoredCartId } from "../utils/guestToken";

// Local test 2026-12-23 (URD1-MXZRW2U7-AA0FDC): the bag icon still counted the ordered item on the
// confirmation page. The page load had just been given the old bag; the server closed it a moment
// later and answered "no cart" to the question asked after the order, which was ignored.
const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("@/lib/api/apiClient", () => ({
  shopperGet: api.get,
  shopperPost: api.post,
  shopperPatch: vi.fn(),
  shopperPut: vi.fn(),
  shopperDelete: vi.fn(),
}));

import { applyServerCart, takeBagFromServer } from "./applyServerCart";
import { createOrResolveCart } from "./cart.service";

const orderedBag = {
  cartId: "ordered-cart",
  context: { zoneId: "zone-URD1", zoneCode: "URD1", legalEntityCode: "URD1", currencyCode: "AED" },
  currency: "AED",
  items: [
    { cartItemId: "line-1", variantId: "v1", sku: "SKU1", productName: "Tobacco 01", quantity: "1", unitPriceEstimate: "230" },
  ],
} as unknown as ApiCart;

const refused = (status: number, code: string) => new ApiClientError(status, { code });

describe("the bag after an order", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/~URD1/order-confirmation/order-1");
  });
  afterEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    useCartStore.setState({ lines: [], cartId: null, totals: null });
    window.history.replaceState(null, "", "/");
  });

  it("is empty when the server has no bag any more", async () => {
    applyServerCart(orderedBag);
    api.get.mockRejectedValueOnce(refused(404, "STOREFRONT_CART_NOT_FOUND"));

    expect(await takeBagFromServer("order-1")).toBe(true);

    expect(useCartStore.getState().itemCount()).toBe(0);
    expect(useCartStore.getState().cartId).toBeNull();
    expect(getStoredCartId()).toBeNull();
  });

  it("stays empty when the page load's own answer, with the old bag, comes late", async () => {
    let answer: (cart: ApiCart) => void = () => {};
    api.post.mockReturnValueOnce(new Promise<ApiCart>((resolve) => (answer = resolve)));
    api.get.mockRejectedValueOnce(refused(404, "STOREFRONT_CART_NOT_FOUND"));

    const pageLoad = createOrResolveCart().then(applyServerCart);
    const afterOrder = takeBagFromServer("order-1");
    await Promise.resolve();
    answer(orderedBag);
    await Promise.all([pageLoad, afterOrder]);

    expect(useCartStore.getState().itemCount()).toBe(0);
  });

  it("stays on screen when the server cannot be asked", async () => {
    applyServerCart(orderedBag);
    api.get.mockRejectedValueOnce(refused(503, "UNAVAILABLE"));

    expect(await takeBagFromServer("order-1")).toBe(false);

    expect(useCartStore.getState().itemCount()).toBe(1);
  });

  it("stays on screen when the payment failed", async () => {
    applyServerCart(orderedBag);
    api.get.mockRejectedValueOnce(refused(404, "STOREFRONT_CART_NOT_FOUND"));

    expect(await takeBagFromServer("order-1", true)).toBe(false);

    expect(useCartStore.getState().itemCount()).toBe(1);
  });
});
