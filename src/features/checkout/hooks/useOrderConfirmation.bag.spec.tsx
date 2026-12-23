import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore } from "@/stores/useCartStore";
import { useOrderConfirmation } from "./useOrderConfirmation";

const api = vi.hoisted(() => ({
  getOrder: vi.fn(),
  pollUntilPaymentSettles: vi.fn(),
  getActiveCart: vi.fn(),
}));

vi.mock("../api/orders.service", () => ({ getOrder: api.getOrder, pollUntilPaymentSettles: api.pollUntilPaymentSettles }));
vi.mock("@/features/cart/api/cart.service", () => ({ bagOpened: async () => {}, getActiveCart: api.getActiveCart }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("@/features/promotions/utils/promotionAnalytics", () => ({ trackPromotion: vi.fn() }));

const paidOrder = {
  orderId: "ord-1",
  orderNumber: "UAE-1001",
  paymentStatus: "PAID",
  customerState: "CONFIRMED",
  selectedPaymentMethod: { providerCode: "stripe", methodCode: "card" },
  lines: [{ quantity: "1" }],
  addresses: [],
  customer: { isGuest: true, email: "shopper@example.test", fullName: "Test Shopper" },
  totals: {},
};

const emptyBag = {
  cartId: "cart-new",
  status: "ACTIVE",
  pendingPayment: null,
  context: {},
  items: [],
  itemCount: 0,
  totalQuantity: "0",
  subtotalEstimate: "0.00",
  discountEstimate: "0.00",
  taxEstimate: "0.00",
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

// UAE-G1235: paid in the card form on the checkout page, the shopper reached the confirmation with
// the bag never emptied: the bag icon still counted the ordered item.
describe("the order confirmation takes the bag from the server", () => {
  beforeEach(() => {
    api.getOrder.mockReset().mockResolvedValue(paidOrder);
    api.getActiveCart.mockReset().mockResolvedValue(emptyBag);
    useCartStore.getState().clear();
    useCartStore.getState().addLine({
      variantId: "var-1",
      sku: "SKU-1",
      title: "Musk 74 Poudre",
      unitPrice: 230,
      currency: "AED",
    } as never);
  });

  it("empties the bag icon once a paid order is shown", async () => {
    expect(useCartStore.getState().itemCount()).toBe(1);
    renderHook(() => useOrderConfirmation("ord-1"), { wrapper });
    await waitFor(() => expect(api.getActiveCart).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(useCartStore.getState().itemCount()).toBe(0));
  });

  it("does not count a bag the server still holds for this order (payment or cash on delivery not recorded yet)", async () => {
    api.getActiveCart.mockResolvedValue({
      ...emptyBag,
      cartId: "cart-held",
      status: "AWAITING_PAYMENT",
      items: [{ sku: "SKU-1", variantId: "var-1", quantity: "1", unitPriceEstimate: "230.00" }],
      itemCount: 1,
      totalQuantity: "1",
      pendingPayment: { orderId: "ord-1", orderNumber: "UAE-1001", currencyCode: "AED", totalAmount: "230.00", paymentDueAt: null },
    });
    renderHook(() => useOrderConfirmation("ord-1"), { wrapper });
    await waitFor(() => expect(api.getActiveCart).toHaveBeenCalled());
    await waitFor(() => expect(useCartStore.getState().itemCount()).toBe(0));
  });

  it("does not wait for a payment still being confirmed to drop a bag held for the order", async () => {
    api.getOrder.mockResolvedValue({ ...paidOrder, paymentStatus: "PENDING", selectedPaymentMethod: { providerCode: "smoke_payment", methodCode: "test" } });
    api.pollUntilPaymentSettles.mockReturnValue(new Promise(() => {}));
    api.getActiveCart.mockResolvedValue({
      ...emptyBag,
      status: "AWAITING_PAYMENT",
      items: [{ sku: "SKU-1", variantId: "var-1", quantity: "1", unitPriceEstimate: "230.00" }],
      itemCount: 1,
      pendingPayment: { orderId: "ord-1", orderNumber: "UAE-1001", currencyCode: "AED", totalAmount: "230.00", paymentDueAt: null },
    });
    renderHook(() => useOrderConfirmation("ord-1"), { wrapper });
    await waitFor(() => expect(useCartStore.getState().itemCount()).toBe(0));
  });

  // Owner, Azure dev 2026-12-23: the bag read empty after a failed payment, then came back.
  it("keeps the bag on screen when the payment did not go through", async () => {
    api.getOrder.mockResolvedValue({ ...paidOrder, paymentStatus: "CANCELLED" });
    api.getActiveCart.mockResolvedValue({
      ...emptyBag,
      cartId: "cart-held",
      status: "AWAITING_PAYMENT",
      items: [{ sku: "SKU-1", variantId: "var-1", quantity: "1", unitPriceEstimate: "230.00" }],
      itemCount: 1,
      totalQuantity: "1",
      pendingPayment: { orderId: "ord-1", orderNumber: "UAE-1001", currencyCode: "AED", totalAmount: "230.00", paymentDueAt: null },
    });
    renderHook(() => useOrderConfirmation("ord-1"), { wrapper });
    await waitFor(() => expect(useCartStore.getState().cartId).toBe("cart-held"));
    expect(useCartStore.getState().itemCount()).toBe(1);
  });

  it("keeps the bag as it was when the server cannot be asked", async () => {
    api.getActiveCart.mockRejectedValue(new Error("offline"));
    renderHook(() => useOrderConfirmation("ord-1"), { wrapper });
    await waitFor(() => expect(api.getActiveCart).toHaveBeenCalled());
    expect(useCartStore.getState().itemCount()).toBe(1);
  });
});
