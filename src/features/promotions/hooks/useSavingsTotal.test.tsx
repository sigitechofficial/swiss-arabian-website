import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// Owner (2026-12-11): "Count the gift". Total savings = the line offers + each free gift's catalogue
// value (its struck price); sale was-prices are not counted. Shared by SA and Sapil (bag, drawer, checkout).
vi.mock("./useGiftCatalog", () => ({
  useGiftCatalogMap: () => new Map([["MINI", { sku: "MINI", price: 110, currency: "AED" }]]),
}));
vi.mock("@/stores/useCartStore", () => ({
  useCartStore: (select: (state: { promotions: null }) => unknown) => select({ promotions: null }),
}));
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));

import { useSavingsTotal } from "./useGiftAwards";

const withGift = {
  v: 1,
  applied: [
    {
      kind: "AUTOMATIC",
      type: "GIFT_WITH_PURCHASE",
      code: "GWP",
      giftSelectionMode: "AUTO_FIRST_AVAILABLE",
      giftItems: [{ sku: "MINI", quantity: 1, unitPrice: "0.00" }],
    },
  ],
};

describe("useSavingsTotal", () => {
  it("adds each free gift's catalogue value to the line offers' savings", () => {
    const { result } = renderHook(() => useSavingsTotal(withGift as never, "AED", 113.81));
    expect(result.current).toBe(223.81);
  });

  it("is the line savings alone without a gift, and null when nothing is saved", () => {
    expect(renderHook(() => useSavingsTotal({ v: 1, applied: [] } as never, "AED", 45.14)).result.current).toBe(45.14);
    expect(renderHook(() => useSavingsTotal({ v: 1, applied: [] } as never, "AED", 0)).result.current).toBeNull();
  });
});
