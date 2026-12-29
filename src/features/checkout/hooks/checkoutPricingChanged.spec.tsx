import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import type { CheckoutSessionResponse } from "../types/checkout";
import { useCheckout } from "./useCheckout";

/**
 * BUG-015 (QA 2026-12-12): an automatic offer was paused while the shopper was on checkout. Pay got
 * 409 PRICING_CHANGED (the server re-quoted: subtotal 110, shipping 16, total 126), but "Your order
 * has changed" said Delivery 16 → Free and total 110: the handler rebuilt the session while the
 * bag-changed effect rebuilt it too, and the modal compared against a new session with no delivery
 * method yet. The same session is now read back, and the server's re-quoted money is what is shown.
 */

const api = vi.hoisted(() => ({
  createCheckoutFromCart: vi.fn(),
  getCheckoutSession: vi.fn(),
  cancelCheckout: vi.fn(),
  placeOrder: vi.fn(),
  getActiveCart: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/providers/MarketProvider", () => ({
  useOptionalMarket: () => ({ catalogContext: { zoneCode: "UAE" } }),
}));
vi.mock("@/features/cart/api/cart.service", () => ({ getActiveCart: api.getActiveCart }));
vi.mock("../api/orders.service", async (original) => ({
  ...(await original<typeof import("../api/orders.service")>()),
  placeOrder: api.placeOrder,
}));
vi.mock("../api/checkout.service", () => ({
  cancelCheckout: api.cancelCheckout,
  createCheckoutFromCart: api.createCheckoutFromCart,
  getCheckoutSession: api.getCheckoutSession,
  listDeliveryMethods: vi.fn(async () => [
    {
      zoneDeliveryMethodId: "zdm-1",
      deliveryMethodId: "dm-1",
      partnerCode: "iq",
      methodCode: "standard",
      displayName: "Standard",
      isDefault: true,
      estimatedFee: "16.00",
    },
  ]),
  listPaymentMethods: vi.fn(async () => [
    {
      zonePaymentMethodId: "zpm-cod",
      paymentMethodId: "pm-cod",
      providerCode: "cod",
      methodCode: "cod",
      displayName: "Cash on delivery",
      isDefault: true,
    },
  ]),
  selectCheckoutMethods: vi.fn(async () => offerOn),
  selectDeliveryMethod: vi.fn(async () => offerOn),
  selectPaymentMethod: vi.fn(async () => offerOn),
  setCheckoutAddress: vi.fn(async () => offerOn),
  validateCheckout: vi.fn(async () => ({ ...offerOn, validation: { isValid: true, status: "VALID" } })),
}));

const line: CartLine = {
  cartItemId: "line-1",
  variantId: "v-1",
  slug: "oud",
  title: "Oud",
  unitPrice: 110,
  currency: "AED",
  quantity: 1,
};

function quote(
  id: string,
  totals: { discount: string; shipping: string; total: string },
  delivery: boolean,
): CheckoutSessionResponse {
  return {
    checkoutSessionId: id,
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
    items: [{ cartItemId: "line-1", sku: "SKU", productId: null, variantId: null, quantity: "1", unitPriceEstimate: "110", lineSubtotalEstimate: "110" }],
    priceSnapshots: [],
    inventorySnapshots: [],
    selectedPaymentMethod: null,
    selectedDeliveryMethod: delivery
      ? { deliveryMethodId: "dm-1", zoneDeliveryMethodId: "zdm-1", partnerCode: "iq", methodCode: "standard", estimatedFee: totals.shipping }
      : null,
    validationIssues: [],
    totalsEstimate: { subtotal: "110.00", tax: "0.00", amountPayable: totals.total, ...totals },
    currency: "AED",
    expiresAt: null,
    validation: { isValid: true, status: "VALID" },
  };
}

/** What the shopper saw: a 10 off offer, delivery 16. */
const offerOn = quote("sess-1", { discount: "10.00", shipping: "16.00", total: "116.00" }, true);
/** The same session as the server re-quoted it once the offer was paused. */
const requoted = quote("sess-1", { discount: "0.00", shipping: "16.00", total: "126.00" }, true);
/** A brand new session: no delivery method chosen yet, so no delivery fee. */
const fresh = quote("sess-2", { discount: "0.00", shipping: "0.00", total: "110.00" }, false);

const pricingChanged = () =>
  new ApiClientError(409, {
    code: "PRICING_CHANGED",
    message: "Your order total changed — please review before paying.",
    context: {
      checkoutSessionId: "sess-1",
      previous: { subtotal: "110.00", discount: "10.00", shipping: "16.00", total: "116.00", amountPayable: "116.00" },
      current: { subtotal: "110.00", discount: "0.00", shipping: "16.00", total: "126.00", amountPayable: "126.00" },
    },
  });

const values = {
  email: "shopper@example.test",
  shipping: { fullName: "Q", phone: "+971500000101", address1: "A", address2: "", city: "Dubai", emirate: "Dubai", postalCode: "" },
  billingSameAsShipping: true,
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const bagTotals = (discount: number) => ({
  subtotal: 110,
  total: 126 - discount,
  discount,
  shipping: 16,
  tax: 0,
  amountPayable: null,
  currency: "AED",
  itemCount: 1,
  totalQty: 1,
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  for (const fn of Object.values(api)) fn.mockReset();
  // The first session, then (only if the old path runs) a brand new one without a delivery method.
  api.createCheckoutFromCart.mockResolvedValueOnce(offerOn).mockResolvedValue(fresh);
  api.placeOrder.mockRejectedValue(pricingChanged());
  // The bag read after the refusal: the paused offer is gone, so its discount is too.
  api.getActiveCart.mockResolvedValue({ cartId: "cart-1" });
  useCartStore.setState({
    cartId: "cart-1",
    lines: [line],
    totals: bagTotals(10),
    promotions: null,
    syncing: false,
    setCartFromApi: () => useCartStore.setState({ totals: bagTotals(0) }),
  });
});

async function payAndGetRefused() {
  const { result } = renderHook(() => useCheckout(), { wrapper });
  await waitFor(() => expect(result.current.status).toBe("ready"));
  await waitFor(() => expect(result.current.selectedDeliveryId).toBe("zdm-1"));
  await waitFor(() => expect(result.current.selectedPaymentId).toBe("zpm-cod"));
  await act(async () => {
    await result.current.submitCheckout(values);
  });
  await waitFor(() => expect(result.current.orderChanges).not.toBeNull());
  return result;
}

describe("BUG-015: an offer paused while on checkout", () => {
  it("reads the same session back: delivery unchanged, the new total is the server's, nothing rebuilt", async () => {
    api.getCheckoutSession.mockResolvedValue(requoted);
    const result = await payAndGetRefused();

    const changes = result.current.orderChanges!;
    expect(changes.delivery).toBeNull();
    expect(changes.total).toEqual({ from: 116, to: 126 });
    expect(api.getCheckoutSession).toHaveBeenCalledWith("sess-1");
    // Let any effect that would rebuild run, then check nothing did.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(api.cancelCheckout).not.toHaveBeenCalled();
    expect(api.createCheckoutFromCart).toHaveBeenCalledTimes(1);
    expect(result.current.session?.checkoutSessionId).toBe("sess-1");
    expect(result.current.session?.totalsEstimate.total).toBe("126.00");
    expect(result.current.orderChanges).toBe(changes);
  });

  it("the session can't be read back: the modal still shows the server's re-quoted money", async () => {
    api.getCheckoutSession.mockRejectedValue(new Error("offline"));
    const result = await payAndGetRefused();

    // The fallback rebuild answered with a session that has no delivery yet; the modal does not
    // turn that into "Delivery 16 → Free".
    const changes = result.current.orderChanges!;
    expect(changes.delivery).toBeNull();
    expect(changes.total).toEqual({ from: 116, to: 126 });
  });

  it("the bag can't be read: the re-read session is still adopted, so Confirm sends the new total", async () => {
    api.getCheckoutSession.mockResolvedValue(requoted);
    api.getActiveCart.mockRejectedValue(new Error("offline"));
    const result = await payAndGetRefused();

    expect(result.current.orderChanges!.total).toEqual({ from: 116, to: 126 });
    expect(result.current.session?.totalsEstimate.total).toBe("126.00");
    expect(api.createCheckoutFromCart).toHaveBeenCalledTimes(1);
  });
});
