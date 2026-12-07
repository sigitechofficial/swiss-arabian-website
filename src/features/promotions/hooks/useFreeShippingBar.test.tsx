import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore } from "@/stores/useCartStore";
import { readApplicablePromotions } from "../types/promotions";

const api = vi.hoisted(() => ({ applicable: { data: undefined as unknown } }));
vi.mock("./useApplicablePromotions", () => ({ useApplicablePromotions: () => api.applicable }));

import { useFreeShippingBar } from "./useFreeShippingBar";

/** UAE-G449: the drawer's bar is the server's free-delivery block, never a client heuristic. */
describe("useFreeShippingBar", () => {
  beforeEach(() => {
    useCartStore.setState({ promotions: null, totals: null, syncing: false });
  });

  it("does not celebrate a shipping-named offer the server did not apply", () => {
    // Old client: "Free delivery over AED 150" in the title and a raw subtotal of 160 meant unlocked.
    api.applicable = {
      data: readApplicablePromotions({
        offers: [{ campaignCode: "SHIP_FREE_150", title: "Free delivery over AED 150", applied: false }],
        freeDelivery: {
          state: "IN_PROGRESS",
          source: "METHOD_THRESHOLD",
          method: { code: "standard", name: "Standard delivery" },
          currencyCode: "AED",
          threshold: "150.00",
          spent: "128.00",
          remaining: "22.00",
          progressPercent: 85,
        },
      }),
    };
    const { result } = renderHook(() => useFreeShippingBar());
    expect(result.current.unlocked).toBe(false);
    expect(result.current.remaining).toBe(22);
    // The server's whole percent, drawn as sent (UAE-G449 review): never worked out here.
    expect(result.current.progressPercent).toBe(85);
    expect(result.current.freeDelivery.method?.name).toBe("Standard delivery");
  });

  it("shows no bar when the server has no free delivery to offer", () => {
    api.applicable = { data: readApplicablePromotions({ offers: [{ campaignCode: "SHIPPING_GIFT", title: "Ship a gift" }] }) };
    const { result } = renderHook(() => useFreeShippingBar());
    expect(result.current.showBar).toBe(false);
    expect(result.current.unlocked).toBe(false);
  });

  it("is unlocked when the server says so", () => {
    api.applicable = {
      data: readApplicablePromotions({ freeDelivery: { state: "UNLOCKED", source: "PROMOTION", campaignCode: "SHIPFREE", currencyCode: "AED", progressPercent: 100 } }),
    };
    const { result } = renderHook(() => useFreeShippingBar());
    expect(result.current.unlocked).toBe(true);
    expect(result.current.progressPercent).toBe(100);
  });

  it("shows nothing, never a made-up bar, for a block on its way without its amounts", () => {
    // "spent" missing used to read as "nothing spent" (0%).
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    api.applicable = {
      data: readApplicablePromotions({
        freeDelivery: { state: "IN_PROGRESS", source: "METHOD_THRESHOLD", currencyCode: "AED", threshold: "150.00", remaining: "22.00" },
      }),
    };
    const { result } = renderHook(() => useFreeShippingBar());
    expect(result.current.showBar).toBe(false);
    expect(result.current.progressPercent).toBeNull();
    expect(errors).toHaveBeenCalled();
    errors.mockRestore();
  });
});
