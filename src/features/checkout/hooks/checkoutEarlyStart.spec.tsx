import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import type { CheckoutSessionResponse } from "../types/checkout";
import { useCheckout } from "./useCheckout";

/**
 * QA-123: a guest's checkout asked for its session only after the bag read answered
 * (~0.5 s later on a new checkout). It now asks while the bag is being read, with the
 * cart id saved for this market, and checks the answer against the bag once it is known.
 */

const createCheckoutFromCart = vi.hoisted(() => vi.fn());
const cancelCheckout = vi.hoisted(() => vi.fn());
const storage = vi.hoisted(() => ({ cartId: "cart-uae" as string | null, guest: "g1" as string | null, session: false }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/providers/MarketProvider", () => ({
  useOptionalMarket: () => ({ catalogContext: { zoneCode: "UAE" } }),
}));
vi.mock("@/features/cart/api/cart.service", () => ({
  getActiveCart: vi.fn().mockRejectedValue(new Error("not needed")),
}));
vi.mock("@/features/cart/utils/guestToken", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/cart/utils/guestToken")>()),
  getStoredCartId: () => storage.cartId,
  readGuestToken: () => storage.guest,
}));
vi.mock("@/lib/auth/token", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/token")>()),
  hasStoredSession: () => storage.session,
}));
vi.mock("../api/checkout.service", () => ({
  cancelCheckout,
  createCheckoutFromCart,
  getCheckoutSession: vi.fn().mockRejectedValue(new Error("none")),
  listDeliveryMethods: vi.fn().mockResolvedValue([]),
  listPaymentMethods: vi.fn().mockResolvedValue([]),
  selectCheckoutMethods: vi.fn(),
  selectDeliveryMethod: vi.fn(),
  selectPaymentMethod: vi.fn(),
  setCheckoutAddress: vi.fn(),
  validateCheckout: vi.fn(),
}));

const line = (id: string): CartLine => ({
  cartItemId: id,
  variantId: `v-${id}`,
  slug: "oud",
  title: "Oud",
  unitPrice: 100,
  currency: "AED",
  quantity: 1,
});

function sessionFor(cartId: string, lineId: string): CheckoutSessionResponse {
  return {
    checkoutSessionId: `sess-${cartId}-${lineId}`,
    status: "VALID",
    context: {
      zoneId: null,
      zoneCode: "UAE",
      legalEntityCode: "SA",
      salesChannelId: null,
      salesChannelCode: null,
      countryCode: "AE",
      currencyCode: "AED",
      languageCode: "en",
    },
    cartId,
    items: [{ cartItemId: lineId, sku: "SKU", productId: null, variantId: null, quantity: "1", unitPriceEstimate: "100", lineSubtotalEstimate: "100" }],
    priceSnapshots: [],
    inventorySnapshots: [],
    selectedPaymentMethod: null,
    selectedDeliveryMethod: null,
    validationIssues: [],
    totalsEstimate: { subtotal: "100.00", discount: "0.00", shipping: "0.00", tax: "0.00", total: "100.00" },
    currency: "AED",
    expiresAt: null,
    validation: { isValid: false, status: "DRAFT" },
    promotionSnapshot: {
      v: 1,
      computedAt: null,
      context: { brandCode: null, zoneCode: "UAE", currencyCode: "AED", salesChannelCode: null },
      applied: [],
      lineAllocations: [],
      totals: { discountTotal: "0.00", shippingDiscount: "0.00" },
      rejected: [],
    },
  };
}

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  localStorage.clear();
  storage.cartId = "cart-uae";
  storage.guest = "g1";
  storage.session = false;
  createCheckoutFromCart.mockReset();
  cancelCheckout.mockReset().mockResolvedValue(undefined);
  createCheckoutFromCart.mockImplementation(async ({ cartId }: { cartId: string }) => sessionFor(cartId, "line-1"));
  // The page as it opens: lines kept from the last visit, the bag read not answered yet.
  useCartStore.setState({ cartId: null, lines: [line("line-1")], totals: null, promotions: null, syncing: false, pendingPayment: null });
  useAuthStore.setState({ bootstrapped: true, user: null });
  useUiStore.setState({ marketResolution: "confirmed" });
});

/** The bag read answers (what applyServerCart does). */
async function bagAnswers(lines: CartLine[], extra: Partial<ReturnType<typeof useCartStore.getState>> = {}) {
  await act(async () => {
    useCartStore.setState({ cartId: "cart-uae", lines, ...extra });
  });
}

/** Owner, 2026-12-23: Pay, then the logo, then checkout again: "being confirmed, can't be changed". */
describe("checkout while the bag comes back from an unpaid order", () => {
  it("asks for nothing until the bag is back", async () => {
    const { result, rerender } = renderHook(({ resumingBag }) => useCheckout({ resumingBag }), {
      wrapper,
      initialProps: { resumingBag: true },
    });
    await bagAnswers([line("line-1")]);
    expect(createCheckoutFromCart).not.toHaveBeenCalled();
    rerender({ resumingBag: false });
    await waitFor(() => expect(result.current.session?.cartId).toBe("cart-uae"));
    expect(result.current.errorMsg).toBeNull();
  });
});

describe("checkout early start (guest)", () => {
  it("asks for the session before the bag read answers, and uses that answer", async () => {
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(createCheckoutFromCart).toHaveBeenCalledTimes(1));
    expect(createCheckoutFromCart).toHaveBeenCalledWith({ cartId: "cart-uae" });
    expect(result.current.session).toBeNull();

    await bagAnswers([line("line-1")]);
    await waitFor(() => expect(result.current.session?.cartId).toBe("cart-uae"));
    expect(createCheckoutFromCart).toHaveBeenCalledTimes(1);
    expect(cancelCheckout).not.toHaveBeenCalled();
  });

  it("refreshes the same session when the bag the server answered differs from the lines kept locally", async () => {
    const early = sessionFor("cart-uae", "line-1");
    createCheckoutFromCart
      .mockImplementationOnce(async () => early)
      // Resuming the live session re-reads the bag: same session, the bag's lines.
      .mockImplementationOnce(async () => ({ ...sessionFor("cart-uae", "line-2"), checkoutSessionId: early.checkoutSessionId }));
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(createCheckoutFromCart).toHaveBeenCalledTimes(1));

    await bagAnswers([line("line-2")]);
    await waitFor(() => expect(result.current.session?.items[0]?.cartItemId).toBe("line-2"));
    expect(result.current.session?.checkoutSessionId).toBe(early.checkoutSessionId);
    expect(cancelCheckout).not.toHaveBeenCalled();
    expect(createCheckoutFromCart).toHaveBeenCalledTimes(2);
  });

  it("cancels and starts again only when the refreshed session still does not match the bag", async () => {
    createCheckoutFromCart
      .mockImplementationOnce(async () => sessionFor("cart-uae", "line-1"))
      .mockImplementationOnce(async () => sessionFor("cart-uae", "line-1"))
      .mockImplementationOnce(async () => sessionFor("cart-uae", "line-2"));
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(createCheckoutFromCart).toHaveBeenCalledTimes(1));

    await bagAnswers([line("line-2")]);
    await waitFor(() => expect(result.current.session?.items[0]?.cartItemId).toBe("line-2"));
    expect(cancelCheckout).toHaveBeenCalledTimes(1);
    expect(createCheckoutFromCart).toHaveBeenCalledTimes(3);
  });

  it("takes the usual way when the early ask was refused (a held bag released since)", async () => {
    createCheckoutFromCart
      .mockRejectedValueOnce(Object.assign(new Error("held"), { status: 409 }))
      .mockImplementationOnce(async () => sessionFor("cart-uae", "line-1"));
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(createCheckoutFromCart).toHaveBeenCalledTimes(1));

    await bagAnswers([line("line-1")]);
    await waitFor(() => expect(result.current.session?.cartId).toBe("cart-uae"));
    expect(result.current.status).not.toBe("error");
    expect(createCheckoutFromCart).toHaveBeenCalledTimes(2);
  });

  it("does not ask early for a signed-in shopper (the bag may be merged first)", async () => {
    storage.session = true;
    renderHook(() => useCheckout(), { wrapper });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(createCheckoutFromCart).not.toHaveBeenCalled();
  });

  it("does not ask early before the market is confirmed or without a saved cart", async () => {
    useUiStore.setState({ marketResolution: "pending" });
    const { rerender } = renderHook(() => useCheckout(), { wrapper });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(createCheckoutFromCart).not.toHaveBeenCalled();

    storage.cartId = null;
    await act(async () => {
      useUiStore.setState({ marketResolution: "confirmed" });
    });
    rerender();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(createCheckoutFromCart).not.toHaveBeenCalled();
  });
});
