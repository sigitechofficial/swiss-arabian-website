import { afterEach, describe, expect, it } from "vitest";
import { useCartStore } from "@/stores/useCartStore";
import type { ApiCart } from "../types/cart";
import { getStoredCartId } from "../utils/guestToken";
import { applyServerCart } from "./applyServerCart";

// Azure dev QA-17: after "Switch to KSA" the UAE cart's reply landed on the KSA page and was saved
// and shown as the KSA bag (its id and lines under the KSA keys).
function cartOf(zoneCode: string, cartId: string): ApiCart {
  return {
    cartId,
    context: { zoneId: `zone-${zoneCode}`, zoneCode, legalEntityCode: zoneCode, currencyCode: "AED" },
    currency: zoneCode === "KSA" ? "SAR" : "AED",
    items: [
      {
        cartItemId: `${cartId}-line`,
        variantId: "v1",
        sku: "SKU1",
        productName: "Shaghaf Oud",
        quantity: "2",
        unitPriceEstimate: "160",
      },
    ],
  } as unknown as ApiCart;
}

function onMarketPage(code: string) {
  window.history.replaceState(null, "", `/~${code}/products/shaghaf-oud-75ml`);
}

describe("a server cart is taken in only by its own market's page", () => {
  afterEach(() => {
    window.localStorage.clear();
    useCartStore.setState({ lines: [], cartId: null, totals: null });
    window.history.replaceState(null, "", "/");
  });

  it("shows and saves this market's cart", () => {
    onMarketPage("KSA");
    expect(applyServerCart(cartOf("KSA", "ksa-cart"))).toBe(true);
    expect(useCartStore.getState().cartId).toBe("ksa-cart");
    expect(useCartStore.getState().lines).toHaveLength(1);
    expect(getStoredCartId()).toBe("ksa-cart");
  });

  it("files another market's late reply under that market and leaves this bag alone", () => {
    onMarketPage("KSA");
    expect(applyServerCart(cartOf("URD1", "uae-cart"))).toBe(false);
    expect(useCartStore.getState().cartId).toBeNull();
    expect(useCartStore.getState().lines).toEqual([]);
    expect(getStoredCartId()).toBeNull();
    onMarketPage("URD1");
    expect(getStoredCartId()).toBe("uae-cart");
  });

  it("the store itself refuses another market's cart", () => {
    onMarketPage("KSA");
    useCartStore.getState().setCartFromApi(cartOf("URD1", "uae-cart"));
    expect(useCartStore.getState().lines).toEqual([]);
    expect(useCartStore.getState().cartId).toBeNull();
  });
});
