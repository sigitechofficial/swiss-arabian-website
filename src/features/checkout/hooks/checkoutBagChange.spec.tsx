import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import type { CheckoutSessionResponse } from "../types/checkout";
import { useCheckout } from "./useCheckout";

/**
 * Tester 2026-12-12: adding "Don't miss this" on checkout cancelled the session and made a new one,
 * so the methods, the card form and the total all loaded again (~5 s with the old total showing and
 * Pay still on). The live session is now refreshed in place, and the page says it is updating.
 */

const createCheckoutFromCart = vi.hoisted(() => vi.fn());
const listDeliveryMethods = vi.hoisted(() => vi.fn());
const cancelCheckout = vi.hoisted(() => vi.fn());
const setCheckoutAddressMock = vi.hoisted(() => vi.fn());
const market = vi.hoisted(() => ({ zoneCode: "UAE" }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/providers/MarketProvider", () => ({
  useOptionalMarket: () => ({ catalogContext: { zoneCode: market.zoneCode } }),
}));
vi.mock("@/features/cart/api/cart.service", () => ({
  getActiveCart: vi.fn().mockRejectedValue(new Error("not needed")),
}));
vi.mock("../api/checkout.service", () => ({
  cancelCheckout,
  createCheckoutFromCart,
  getCheckoutSession: vi.fn().mockRejectedValue(new Error("none")),
  listDeliveryMethods,
  listPaymentMethods: vi.fn().mockResolvedValue([]),
  // Answers with the session the page already has.
  selectCheckoutMethods: vi.fn(async () => createCheckoutFromCart.mock.results.at(-1)?.value),
  selectDeliveryMethod: vi.fn(),
  selectPaymentMethod: vi.fn(),
  setCheckoutAddress: setCheckoutAddressMock,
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

function sessionWith(lineIds: string[]): CheckoutSessionResponse {
  return {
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
    cartId: "cart-uae",
    items: lineIds.map((id) => ({ cartItemId: id, sku: "SKU", productId: null, variantId: null, quantity: "1", unitPriceEstimate: "100", lineSubtotalEstimate: "100" })),
    priceSnapshots: [],
    inventorySnapshots: [],
    selectedPaymentMethod: null,
    selectedDeliveryMethod: null,
    validationIssues: [],
    totalsEstimate: { subtotal: "100.00", discount: "0.00", shipping: "0.00", tax: "0.00", total: String(100 * lineIds.length), amountPayable: String(100 * lineIds.length) },
    currency: "AED",
    expiresAt: null,
    validation: { isValid: true, status: "VALID" },
  };
}

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  localStorage.clear();
  createCheckoutFromCart.mockReset();
  cancelCheckout.mockReset();
  listDeliveryMethods.mockReset().mockResolvedValue([]);
  useCartStore.setState({ cartId: "cart-uae", lines: [line("line-1")], totals: null, promotions: null, syncing: false });
});

describe("a bag change on the checkout page", () => {
  it("refreshes the same session: no cancel, no new session, the delivery list is read once more", async () => {
    createCheckoutFromCart
      .mockResolvedValueOnce(sessionWith(["line-1"]))
      .mockResolvedValueOnce(sessionWith(["line-1", "line-2"]));
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(result.current.session?.checkoutSessionId).toBe("sess-1"));
    await waitFor(() => expect(listDeliveryMethods).toHaveBeenCalledTimes(1));
    expect(result.current.updating).toBe(false);

    // The add is on its way: the page says the total is updating.
    await act(async () => {
      useCartStore.setState({ syncing: true, lines: [line("line-1"), { ...line("line-2"), cartItemId: undefined }] });
    });
    expect(result.current.updating).toBe(true);

    // The add answered: the live session is refreshed with the new line.
    await act(async () => {
      useCartStore.setState({ syncing: false, lines: [line("line-1"), line("line-2")] });
    });
    await waitFor(() => expect(result.current.session?.items).toHaveLength(2));
    await waitFor(() => expect(result.current.updating).toBe(false));
    expect(result.current.session?.checkoutSessionId).toBe("sess-1");
    expect(cancelCheckout).not.toHaveBeenCalled();
    expect(createCheckoutFromCart).toHaveBeenCalledTimes(2);
    // Once for the new bag: delivery can be priced by weight (ST-24), so other items can change it.
    await waitFor(() => expect(listDeliveryMethods).toHaveBeenCalledTimes(2));
  });

  // Tester 2026-12-12: Pay pressed 0.5 s after an add sent the old total (the server refused it).
  it("does nothing when Pay is pressed while the total is updating", async () => {
    // Fully covered by a tender, so only a delivery method is needed to submit.
    createCheckoutFromCart.mockResolvedValue({
      ...sessionWith(["line-1"]),
      totalsEstimate: { subtotal: "100.00", discount: "0.00", shipping: "0.00", tax: "0.00", total: "100.00", amountPayable: "0" },
    });
    listDeliveryMethods.mockResolvedValue([
      { zoneDeliveryMethodId: "zdm-1", deliveryMethodId: "dm-1", partnerCode: "iq", methodCode: "standard", displayName: "Standard", isDefault: true, estimatedFee: "0" },
    ]);
    setCheckoutAddressMock.mockReset().mockRejectedValue(new Error("stop after the address"));
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(result.current.selectedDeliveryId).toBe("zdm-1"));
    const values = {
      email: "shopper@example.test",
      shipping: { fullName: "Q", phone: "+971500000101", address1: "A", address2: "", city: "Dubai", emirate: "Dubai", postalCode: "" },
      billingSameAsShipping: true,
    };
    await act(async () => {
      useCartStore.setState({ syncing: true });
    });
    await act(async () => {
      await result.current.submitCheckout(values);
    });
    expect(setCheckoutAddressMock).not.toHaveBeenCalled();

    // Once the total is in, Pay goes ahead as before.
    await act(async () => {
      useCartStore.setState({ syncing: false });
    });
    await act(async () => {
      await result.current.submitCheckout(values);
    });
    expect(setCheckoutAddressMock).toHaveBeenCalledTimes(1);
  });
});

describe("BUG-009: the delivery price follows the bag on the same session", () => {
  const standard = (fee: string) => ({
    zoneDeliveryMethodId: "zdm-1",
    deliveryMethodId: "dm-1",
    partnerCode: "iq",
    methodCode: "standard",
    displayName: "Standard",
    isDefault: true,
    estimatedFee: fee,
  });
  const priced = (lineIds: string[], subtotal: string, shipping: string): CheckoutSessionResponse => ({
    ...sessionWith(lineIds),
    totalsEstimate: { subtotal, discount: "0.00", shipping, tax: "0.00", total: String(Number(subtotal) + Number(shipping)) },
    selectedDeliveryMethod: {
      deliveryMethodId: "dm-1",
      zoneDeliveryMethodId: "zdm-1",
      partnerCode: "iq",
      methodCode: "standard",
      estimatedFee: shipping,
    },
  });

  it("reads the delivery list again once the bag crosses the free-delivery threshold, keeping the choice", async () => {
    createCheckoutFromCart
      .mockResolvedValueOnce(priced(["line-1"], "100.00", "16.00"))
      .mockResolvedValueOnce(priced(["line-1", "line-2"], "200.00", "0.00"));
    listDeliveryMethods.mockResolvedValueOnce([standard("16.00")]).mockResolvedValueOnce([standard("0.00")]);
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(result.current.selectedDeliveryId).toBe("zdm-1"));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.deliveryMethods[0].estimatedFee).toBe("16.00");
    expect(listDeliveryMethods).toHaveBeenCalledTimes(1);

    await act(async () => {
      useCartStore.setState({ lines: [line("line-1"), line("line-2")] });
    });
    await waitFor(() => expect(result.current.session?.totalsEstimate?.subtotal).toBe("200.00"));
    await waitFor(() => expect(listDeliveryMethods).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.deliveryMethods[0].estimatedFee).toBe("0.00"));
    expect(result.current.selectedDeliveryId).toBe("zdm-1");
    expect(result.current.session?.checkoutSessionId).toBe("sess-1");
    expect(cancelCheckout).not.toHaveBeenCalled();
  });

  it("shows the chosen method at the session's fee even while the list still has the old one", async () => {
    createCheckoutFromCart
      .mockResolvedValueOnce(priced(["line-1"], "100.00", "16.00"))
      .mockResolvedValueOnce(priced(["line-1", "line-2"], "200.00", "0.00"));
    // The second read fails: the list keeps 16, the chosen method still says what the session says.
    listDeliveryMethods.mockResolvedValueOnce([standard("16.00")]).mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    await waitFor(() => expect(result.current.selectedDeliveryId).toBe("zdm-1"));

    await act(async () => {
      useCartStore.setState({ lines: [line("line-1"), line("line-2")] });
    });
    await waitFor(() => expect(listDeliveryMethods).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.deliveryMethods[0].estimatedFee).toBe("0.00"));
  });
});
