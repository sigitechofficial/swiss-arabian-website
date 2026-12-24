import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// QA-123: every server answer with a bag has already been checked (reading the bag runs the same
// check as POST /validate). The bag page checked it again on open: ~0.8 s of server time and, by
// re-stamping the quote, a second offers request. It now checks only a bag that is not fresh.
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

describe("the bag page's check when it opens", () => {
  beforeEach(() => {
    api.read.mockReset().mockResolvedValue({ cartId: "c1" });
    api.validate.mockReset().mockResolvedValue({ cartId: "c1" });
  });

  it("does not check again a bag the server answered moments ago (the page load's own read)", async () => {
    useCartStore.setState({ cartId: "c1", checkedAt: Date.now() - 2_000 });
    renderHook(() => useBagPage(), { wrapper });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(api.read).not.toHaveBeenCalled();
    expect(api.validate).not.toHaveBeenCalled();
  });

  it("reads a bag that is not fresh once, through the shared read, never a second POST /validate", async () => {
    useCartStore.setState({ cartId: "c1", checkedAt: Date.now() - 60_000 });
    renderHook(() => useBagPage(), { wrapper });
    await waitFor(() => expect(api.read).toHaveBeenCalledTimes(1));
    expect(api.read).toHaveBeenCalledWith("c1");
    expect(api.validate).not.toHaveBeenCalled();
  });

  it("reads a bag the server has not answered in this visit", async () => {
    useCartStore.setState({ cartId: "c1", checkedAt: null });
    renderHook(() => useBagPage(), { wrapper });
    await waitFor(() => expect(api.read).toHaveBeenCalledTimes(1));
  });
});

describe("the cart store", () => {
  it("stamps checkedAt on every server answer and never saves it", () => {
    useCartStore.setState({ checkedAt: null });
    const before = Date.now();
    useCartStore.getState().setCartFromApi({ cartId: "c1", items: [], totals: null } as never);
    expect(useCartStore.getState().checkedAt).toBeGreaterThanOrEqual(before);
    const saved = useCartStore.persist.getOptions().partialize?.(useCartStore.getState()) as Record<string, unknown>;
    expect(saved).not.toHaveProperty("checkedAt");
  });
});
