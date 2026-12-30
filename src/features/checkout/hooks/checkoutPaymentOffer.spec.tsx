import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import type { CheckoutSessionResponse } from "../types/checkout";
import { useCheckout } from "./useCheckout";

/**
 * Cash on delivery stopped being possible after the shopper chose it: a product without it came
 * into the bag, or the server refused the order. The payment list was read once per checkout, so
 * it went on offering COD and every try was refused the same way.
 */
const api = vi.hoisted(() => ({
  createCheckoutFromCart: vi.fn(),
  getCheckoutSession: vi.fn(),
  placeOrder: vi.fn(),
  listPaymentMethods: vi.fn(),
  selectCheckoutMethods: vi.fn(),
  selectPaymentMethod: vi.fn(),
  validateCheckout: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/providers/MarketProvider", () => ({
  useOptionalMarket: () => ({ catalogContext: { zoneCode: "UAE" } }),
}));
vi.mock("@/features/cart/api/cart.service", () => ({ getActiveCart: vi.fn(async () => ({ cartId: "cart-1" })) }));
vi.mock("../api/orders.service", async (original) => ({
  ...(await original<typeof import("../api/orders.service")>()),
  placeOrder: api.placeOrder,
}));
vi.mock("../api/checkout.service", () => ({
  ...api,
  cancelCheckout: vi.fn(),
  listDeliveryMethods: vi.fn(async () => [
    { zoneDeliveryMethodId: "zdm-1", deliveryMethodId: "dm-1", partnerCode: "iq", methodCode: "standard", displayName: "Standard", isDefault: true, estimatedFee: "0" },
  ]),
  selectDeliveryMethod: vi.fn(),
  setCheckoutAddress: vi.fn(async () => undefined),
}));

const method = (code: string, isDefault: boolean) => ({
  zonePaymentMethodId: `zpm-${code}`,
  paymentMethodId: `pm-${code}`,
  providerCode: code,
  methodCode: code,
  displayName: code,
  isDefault,
});
const COD = method("cod", true);
const BANK = method("bank_transfer", false);

const session = (blocked: string[] = []): CheckoutSessionResponse => ({
  checkoutSessionId: "sess-1",
  status: "VALID",
  context: { zoneId: null, zoneCode: "UAE", legalEntityCode: "SA", salesChannelId: null, salesChannelCode: null, countryCode: "AE", currencyCode: "AED", languageCode: "en" },
  cartId: "cart-1",
  items: [{ cartItemId: "line-1", sku: "SKU", productId: null, variantId: null, quantity: "1", unitPriceEstimate: "110", lineSubtotalEstimate: "110" }],
  priceSnapshots: [],
  inventorySnapshots: [],
  selectedPaymentMethod: null,
  selectedDeliveryMethod: { deliveryMethodId: "dm-1", zoneDeliveryMethodId: "zdm-1", partnerCode: "iq", methodCode: "standard", estimatedFee: "0" },
  validationIssues: [],
  totalsEstimate: { subtotal: "110.00", discount: "0.00", shipping: "0.00", tax: "0.00", total: "110.00", amountPayable: "110.00" },
  currency: "AED",
  expiresAt: null,
  validation: { isValid: true, status: "VALID" },
  codBlock: blocked.length
    ? { code: "COD_NOT_AVAILABLE_FOR_PRODUCTS", products: blocked.map((name) => ({ productId: name, name })) }
    : null,
});

const line: CartLine = { cartItemId: "line-1", variantId: "v-1", slug: "oud", title: "Oud", unitPrice: 110, currency: "AED", quantity: 1 };
const values = {
  email: "shopper@example.test",
  shipping: { fullName: "Q", phone: "+971500000101", address1: "A", address2: "", city: "Dubai", emirate: "Dubai", postalCode: "" },
  billingSameAsShipping: true,
};

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  for (const fn of Object.values(api)) fn.mockReset();
  api.createCheckoutFromCart.mockResolvedValue(session());
  api.selectCheckoutMethods.mockResolvedValue(session());
  api.validateCheckout.mockResolvedValue(session());
  api.listPaymentMethods.mockResolvedValueOnce([COD, BANK]).mockResolvedValue([BANK]);
  // Saving the new choice, and reading the session back, both say what blocks COD.
  api.selectPaymentMethod.mockResolvedValue(session(["Rose 01"]));
  api.getCheckoutSession.mockResolvedValue(session(["Rose 01"]));
  useCartStore.setState({ cartId: "cart-1", lines: [line], promotions: null, syncing: false });
});

async function ready() {
  const { result } = renderHook(() => useCheckout(), { wrapper });
  await waitFor(() => expect(result.current.status).toBe("ready"));
  await waitFor(() => expect(result.current.selectedPaymentId).toBe("zpm-cod"));
  return result;
}

const offered = (result: Awaited<ReturnType<typeof ready>>) =>
  result.current.paymentMethods.map((each) => each.providerCode);

describe("cash on delivery stops being possible after it was chosen", () => {
  it("the bag gets a product without it: the list is read again and another method is chosen", async () => {
    const result = await ready();
    expect(api.listPaymentMethods).toHaveBeenCalledTimes(1);

    await act(async () => result.current.adoptSession(session(["Rose 01"])));

    await waitFor(() => expect(offered(result)).toEqual(["bank_transfer"]));
    expect(result.current.selectedPaymentId).toBe("zpm-bank_transfer");
    expect(api.selectPaymentMethod).toHaveBeenCalledWith("sess-1", "pm-bank_transfer");
    expect(result.current.session?.codBlock?.products[0]?.name).toBe("Rose 01");
    expect(api.listPaymentMethods).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["saving the choice", 400, "CHECKOUT_PAYMENT_METHOD_UNAVAILABLE", "selectCheckoutMethods"],
    ["placing the order", 422, "STOREFRONT_CHECKOUT_VALIDATION_FAILED", "placeOrder"],
  ] as const)("refused when %s: the reason, and a payment choice that works", async (_name, status, code, call) => {
    const result = await ready();
    api[call].mockRejectedValue(new ApiClientError(status, { code, message: "Please choose another one." }));

    await act(async () => {
      await result.current.submitCheckout(values);
    });

    expect(result.current.status).toBe("ready");
    expect(result.current.errorMsg).toBe("Please choose another one.");
    expect(offered(result)).toEqual(["bank_transfer"]);
    expect(result.current.selectedPaymentId).toBe("zpm-bank_transfer");
    expect(result.current.session?.codBlock?.products[0]?.name).toBe("Rose 01");
  });
});
