import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import type { CheckoutSessionResponse } from "../types/checkout";
import { bagLocked } from "@/features/cart/utils/bagLock";
import { useCheckout } from "./useCheckout";
import { setInlineCardComplete, setInlineCardFormStatus } from "../utils/inlineCardState";

/**
 * Paymob takes three tries per payment, then refuses every Pay and its form shows nothing (found
 * 2026-12-23: Pay looked dead). Checkout now gives the order's bag back and opens a new payment.
 */

const api = vi.hoisted(() => ({
  calls: [] as string[],
  session: null as unknown,
  validated: null as unknown,
  setCheckoutAnswers: vi.fn(),
  placeOrder: vi.fn(),
  create: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/providers/MarketProvider", () => ({
  useOptionalMarket: () => ({ catalogContext: { zoneCode: "UAE" } }),
}));
vi.mock("@/features/cart/api/cart.service", () => ({
  getActiveCart: vi.fn().mockRejectedValue(new Error("not needed")),
}));
const returnToCheckout = vi.hoisted(() => vi.fn());
vi.mock("../utils/returnToCheckout", async (original) => ({
  ...(await original<typeof import("../utils/returnToCheckout")>()),
  returnToCheckout,
}));
vi.mock("../utils/startPayment", async (original) => ({
  ...(await original<typeof import("../utils/startPayment")>()),
  startPayment: vi.fn(async () => ({
    kind: "inline",
    inline: { provider: "paymob", clientSecret: "secret-1", publicKey: "pk" },
  })),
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
    createCheckoutFromCart: api.create,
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
        providerCode: "paymob",
        methodCode: "paymob_card",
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

const message = "That payment has had too many tries. Please enter your card details again, then tap Pay now.";

function paymobRefuses() {
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: "paymentResponse", response: { res: { status: 400, data: { msg: "Retry limit reached." } } } },
      }),
    );
  });
}

async function placedOrder() {
  const { result } = renderHook(() => useCheckout(), { wrapper });
  await waitFor(() => expect(result.current.selectedPaymentId).toBe("zpm-card"));
  await act(async () => {
    await result.current.submitCheckout(values as never);
  });
  expect(api.placeOrder).toHaveBeenCalledTimes(1);
  expect(bagLocked()).toBe(true);
  return result;
}

describe("a payment that has had all its tries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    api.session = session;
    api.validated = session;
    api.create.mockImplementation(async () => api.session);
    api.placeOrder.mockResolvedValue({ orderId: "order-1", created: true });
    useCartStore.setState({ cartId: "cart-1", lines: [line] });
    setInlineCardComplete(true);
    setInlineCardFormStatus("ready");
  });

  it("releases the order, opens a new checkout and asks for the card again", async () => {
    const result = await placedOrder();
    returnToCheckout.mockResolvedValue({ kind: "checkout" });
    api.session = { ...session, checkoutSessionId: "sess-2" };
    paymobRefuses();
    await waitFor(() => expect(result.current.errorMsg).toBe(message));
    expect(returnToCheckout).toHaveBeenCalledWith("order-1", { provider: null });
    expect(result.current.session?.checkoutSessionId).toBe("sess-2");
    expect(result.current.status).toBe("ready");
    expect(bagLocked()).toBe(false);
    // The next Pay places a new order instead of paying the old one.
    await act(async () => {
      await result.current.submitCheckout(values as never);
    });
    expect(api.placeOrder).toHaveBeenCalledTimes(2);
  });

  it("keeps the order when it cannot be released, and says so", async () => {
    const result = await placedOrder();
    returnToCheckout.mockResolvedValue({ kind: "kept" });
    paymobRefuses();
    await waitFor(() => expect(result.current.errorMsg).toBeTruthy());
    expect(result.current.errorMsg).not.toBe(message);
    expect(result.current.session?.checkoutSessionId).toBe("sess-1");
  });

  it("does nothing before an order is placed", async () => {
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(result.current.selectedPaymentId).toBe("zpm-card"));
    paymobRefuses();
    expect(returnToCheckout).not.toHaveBeenCalled();
    expect(result.current.errorMsg).toBeNull();
  });
});
