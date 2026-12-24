import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// QA tester (Sapil "Delivery 15 / Total 53"): the bag's total now includes the server's estimate of
// the market's standard delivery. The bag shows that amount as it is (0 = free) and names it.
const api = vi.hoisted(() => ({ read: vi.fn(), validate: vi.fn() }));
vi.mock("../api/cart.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api/cart.service")>()),
  getActiveCart: api.read,
  validateCart: api.validate,
}));
vi.mock("../api/applyServerCart", () => ({ applyServerCart: vi.fn() }));
vi.mock("./useBag", () => ({ useBag: () => ({ lines: [], subtotal: null, itemCount: 1 }) }));
vi.mock("@/hooks/useHydrated", () => ({ useHydrated: () => true }));
vi.mock("@/lib/i18n/useLocaleRouter", () => ({ useLocaleRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/markets/hooks/useSelectedCatalogMarket", () => ({ useSelectedCatalogMarket: () => null }));
vi.mock("@/features/promotions", () => ({
  amountPayableFrom: () => null,
  payableRoundingFrom: () => null,
  shippingDiscountAmount: () => 0,
  storeCreditAppliedFrom: () => 0,
  useApplicablePromotions: () => ({ data: undefined }),
  visibleGiftCards: () => [],
}));

import { useCartStore } from "@/stores/useCartStore";
import { useBagPage } from "./useBagPage";

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

const apiCart = (over: Record<string, unknown> = {}) =>
  ({
    cartId: "c1",
    items: [],
    itemCount: 0,
    totalQuantity: "0",
    subtotalEstimate: "53.00",
    discountEstimate: "0.00",
    taxEstimate: "2.52",
    shippingEstimate: "15.00",
    totalEstimate: "68.00",
    currency: "AED",
    ...over,
  }) as never;

describe("the bag's standard delivery estimate", () => {
  beforeEach(() => {
    api.read.mockReset().mockResolvedValue({ cartId: "c1" });
    useCartStore.setState({ cartId: "c1", checkedAt: Date.now() });
  });

  it("is shown as the server priced it, and named as the estimate", () => {
    useCartStore.getState().setCartFromApi(
      apiCart({ deliveryEstimate: { methodCode: "STD", fee: "15.00", listFee: "15.00", freeBecause: null } }),
    );
    const { result } = renderHook(() => useBagPage(), { wrapper });
    expect(result.current.shippingEstimated).toBe(true);
    expect(result.current.shipping).toBe(15);
  });

  it("reads Free when the estimate is free (no separate free-delivery rule on the page)", () => {
    useCartStore.getState().setCartFromApi(
      apiCart({
        shippingEstimate: "0.00",
        totalEstimate: "120.00",
        deliveryEstimate: { methodCode: "STD", fee: "0.00", listFee: "15.00", freeBecause: "METHOD_THRESHOLD" },
      }),
    );
    const { result } = renderHook(() => useBagPage(), { wrapper });
    expect(result.current.shipping).toBe(0);
  });

  it("has no estimate when the market offers no delivery method (delivery at checkout)", () => {
    useCartStore.getState().setCartFromApi(
      apiCart({ shippingEstimate: "0.00", totalEstimate: "53.00", deliveryEstimate: null }),
    );
    const { result } = renderHook(() => useBagPage(), { wrapper });
    expect(result.current.shippingEstimated).toBe(false);
    expect(result.current.shipping).toBeNull();
  });
});
