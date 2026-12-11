import { afterEach, describe, expect, it } from "vitest";
import { useCartStore } from "@/stores/useCartStore";
import type { ApiCart } from "../types/cart";

// QA-115: after a language switch the kept bag's names are in the other language until the new
// answer lands; the store says which language its lines are in.
function cartIn(languageCode: string, name: string): ApiCart {
  return {
    cartId: "c1",
    context: { zoneId: "zone-URD1", zoneCode: "URD1", legalEntityCode: "URD1", currencyCode: "AED", languageCode },
    currency: "AED",
    items: [{ cartItemId: "c1-line", variantId: "v1", sku: "CASA", productName: name, quantity: "1", unitPriceEstimate: "200" }],
  } as unknown as ApiCart;
}

describe("the bag remembers its lines' language", () => {
  afterEach(() => {
    window.localStorage.clear();
    useCartStore.setState({ lines: [], linesLanguage: null, cartId: null, totals: null });
    window.history.replaceState(null, "", "/");
  });

  it("takes the language of each answer, base language only", () => {
    window.history.replaceState(null, "", "/~URD1/cart");
    useCartStore.getState().setCartFromApi(cartIn("en", "Casablanca"));
    expect(useCartStore.getState().linesLanguage).toBe("en");
    useCartStore.getState().setCartFromApi(cartIn("ar-AE", "كازابلانكا"));
    expect(useCartStore.getState().linesLanguage).toBe("ar");
    expect(useCartStore.getState().lines[0]?.title).toBe("كازابلانكا");
  });
});
