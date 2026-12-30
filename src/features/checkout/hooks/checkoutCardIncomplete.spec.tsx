import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import type { CheckoutSessionResponse } from "../types/checkout";
import { bagLocked } from "@/features/cart/utils/bagLock";
import { useCheckout } from "./useCheckout";
import { INLINE_CARD_INCOMPLETE_EVENT, setInlineCardComplete, setInlineCardFormStatus } from "../utils/inlineCardState";

/**
 * Tester 2026-12-12 (Sapil, Stripe card): Pay with empty card fields placed an unpaid order, then
 * failed with "try another card or contact your bank". A card paid on the page with its details
 * not filled in now places no order: the card form says what is missing.
 */

const api = vi.hoisted(() => ({
  calls: [] as string[],
  session: null as unknown,
  validated: null as unknown,
  setCheckoutAnswers: vi.fn(),
  placeOrder: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/providers/MarketProvider", () => ({
  useOptionalMarket: () => ({ catalogContext: { zoneCode: "UAE" } }),
}));
vi.mock("@/features/cart/api/cart.service", () => ({
  getActiveCart: vi.fn().mockRejectedValue(new Error("not needed")),
}));
vi.mock("../api/orders.service", async (original) => ({
  ...(await original<typeof import("../api/orders.service")>()),
  placeOrder: api.placeOrder,
}));
vi.mock("../api/checkout.service", () => {
  const record = (name: string) => async () => {
    api.calls.push(name);
    return api.session;
  };
  return {
    cancelCheckout: vi.fn(),
    createCheckoutFromCart: vi.fn(async () => api.session),
    getCheckoutSession: vi.fn().mockRejectedValue(new Error("none")),
    listDeliveryMethods: vi.fn(async () => [
      {
        zoneDeliveryMethodId: "zdm-1",
        deliveryMethodId: "dm-1",
        partnerCode: "iq",
        methodCode: "standard",
        displayName: "Standard",
        isDefault: true,
        estimatedFee: "0",
      },
    ]),
    listPaymentMethods: vi.fn(async () => [
      {
        zonePaymentMethodId: "zpm-card",
        paymentMethodId: "pm-card",
        providerCode: "stripe",
        methodCode: "stripe_card",
        displayName: "Card",
        isDefault: true,
      },
    ]),
    openInlineForm: vi.fn(),
    selectCheckoutMethods: vi.fn(async () => api.session),
    selectDeliveryMethod: vi.fn(async () => api.session),
    selectPaymentMethod: vi.fn(async () => api.session),
    setCheckoutAddress: record("address"),
    setCheckoutAnswers: (...args: unknown[]) => {
      api.calls.push("answers");
      api.setCheckoutAnswers(...args);
      return Promise.resolve(api.session);
    },
    validateCheckout: async () => {
      api.calls.push("validate");
      return api.validated;
    },
  };
});

const line: CartLine = {
  cartItemId: "line-1",
  variantId: "v-1",
  slug: "oud",
  title: "Oud",
  unitPrice: 100,
  currency: "AED",
  quantity: 1,
};

const session: CheckoutSessionResponse = {
  checkoutSessionId: "sess-1",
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
  cartId: "cart-1",
  items: [{ cartItemId: "line-1", sku: "SKU", productId: null, variantId: null, quantity: "1", unitPriceEstimate: "100", lineSubtotalEstimate: "100" }],
  priceSnapshots: [],
  inventorySnapshots: [],
  selectedPaymentMethod: null,
  selectedDeliveryMethod: null,
  validationIssues: [],
  totalsEstimate: { subtotal: "100.00", discount: "0.00", shipping: "0.00", tax: "0.00", total: "100.00", amountPayable: "100.00" },
  currency: "AED",
  expiresAt: null,
  validation: { isValid: true, status: "VALID" },
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const values = {
  email: "shopper@example.com",
  shipping: {
    fullName: "Test Shopper",
    phone: "+971501234567",
    address1: "Street 1",
    address2: "",
    city: "Dubai",
    emirate: "Dubai",
    postalCode: "",
  },
  billingSameAsShipping: true,
};

async function submit() {
  api.session = session;
  api.validated = session;
  const { result } = renderHook(() => useCheckout(), { wrapper });
  await waitFor(() => expect(result.current.selectedDeliveryId).toBe("zdm-1"));
  await waitFor(() => expect(result.current.selectedPaymentId).toBe("zpm-card"));
  api.calls.length = 0;
  await act(async () => {
    await result.current.submitCheckout(values);
  });
  return result;
}

beforeEach(() => {
  localStorage.clear();
  api.calls.length = 0;
  api.placeOrder.mockReset().mockRejectedValue(new Error("stop after placing"));
  setInlineCardComplete(null);
  // The card form has loaded unless a test says otherwise.
  setInlineCardFormStatus("ready");
  useCartStore.setState({ cartId: "cart-1", lines: [line], totals: null, promotions: null, syncing: false });
});

describe("paying by card on the page", () => {
  it("places no order while the card details are not filled in, and asks the card form to say so", async () => {
    setInlineCardComplete(false);
    const flagged = vi.fn();
    window.addEventListener(INLINE_CARD_INCOMPLETE_EVENT, flagged);
    await submit();
    window.removeEventListener(INLINE_CARD_INCOMPLETE_EVENT, flagged);
    expect(flagged).toHaveBeenCalledTimes(1);
    expect(api.calls).toEqual([]);
    expect(api.placeOrder).not.toHaveBeenCalled();
  });

  it("places no order while the card form is still loading (tester HIGH 1)", async () => {
    setInlineCardFormStatus("loading");
    setInlineCardComplete(true);
    const result = await submit();
    expect(api.calls).toEqual([]);
    expect(api.placeOrder).not.toHaveBeenCalled();
    expect(result.current.errorMsg).toBeNull();
  });

  it("places no order when the card form failed to load, and says so", async () => {
    setInlineCardFormStatus("failed");
    const result = await submit();
    expect(api.calls).toEqual([]);
    expect(api.placeOrder).not.toHaveBeenCalled();
    expect(result.current.errorMsg).toMatch(/card form/i);
  });

  it("places no order when no card form is shown yet", async () => {
    setInlineCardFormStatus(null);
    await submit();
    expect(api.placeOrder).not.toHaveBeenCalled();
  });

  it("goes on as before once the card details are complete", async () => {
    setInlineCardComplete(true);
    await submit();
    expect(api.calls).toContain("address");
  });
});

describe("Pay, then leaving checkout before the order is placed (owner, 2026-12-23)", () => {
  async function payAndLeave(leaveAt: "validate" | "place") {
    setInlineCardComplete(true);
    api.session = session;
    api.validated = session;
    const view = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(view.result.current.selectedPaymentId).toBe("zpm-card"));
    await waitFor(() => expect(view.result.current.selectedDeliveryId).toBe("zdm-1"));
    if (leaveAt === "place") {
      api.placeOrder.mockReset().mockImplementation(async () => {
        view.unmount();
        return { orderId: "order-1", orderNumber: "N-1" };
      });
    }
    const paid = vi.fn();
    window.addEventListener("sa-inline-pay", paid);
    await act(async () => {
      const pending = view.result.current.submitCheckout(values);
      if (leaveAt === "validate") view.unmount();
      await pending;
    });
    await new Promise((resolve) => setTimeout(resolve, 10));
    window.removeEventListener("sa-inline-pay", paid);
    return paid;
  }

  it("places no order when they left while it was being prepared", async () => {
    const paid = await payAndLeave("validate");
    expect(api.placeOrder).not.toHaveBeenCalled();
    expect(paid).not.toHaveBeenCalled();
    expect(bagLocked()).toBe(false);
  });

  it("neither pays nor locks the bag when they left while it was being placed", async () => {
    const paid = await payAndLeave("place");
    expect(api.placeOrder).toHaveBeenCalledTimes(1);
    expect(paid).not.toHaveBeenCalled();
    expect(bagLocked()).toBe(false);
  });
});
