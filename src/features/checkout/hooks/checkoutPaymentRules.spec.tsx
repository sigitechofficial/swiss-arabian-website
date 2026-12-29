import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import type { CheckoutSessionResponse } from "../types/checkout";
import type { AddressFields } from "../utils/addressSnapshot";
import { useCheckout } from "./useCheckout";
import { PLACE_PAUSE_MS, useDeliveryPlace } from "./useDeliveryPlace";

/** "When to hide a method" (admin: Settings → Payments) while the shopper is on the checkout page. */
const api = vi.hoisted(() => ({
  createCheckoutFromCart: vi.fn(),
  getCheckoutSession: vi.fn(),
  placeOrder: vi.fn(),
  setCheckoutAddress: vi.fn(),
  setCheckoutPlace: vi.fn(),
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
vi.mock("../api/orders.service", () => ({ placeOrder: api.placeOrder }));
vi.mock("../api/checkout.service", () => ({
  ...api,
  cancelCheckout: vi.fn(),
  listDeliveryMethods: vi.fn(async () => [
    { zoneDeliveryMethodId: "zdm-1", deliveryMethodId: "dm-1", partnerCode: "iq", methodCode: "standard", displayName: "Standard", isDefault: true, estimatedFee: "0" },
  ]),
  selectDeliveryMethod: vi.fn(),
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

const session = (hidden: string[] = [], more: Partial<CheckoutSessionResponse> = {}): CheckoutSessionResponse => ({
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
  paymentRules: { hidden, dependsOnPlace: true },
  ...more,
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
  api.selectPaymentMethod.mockResolvedValue(session());
  api.validateCheckout.mockResolvedValue(session());
  api.setCheckoutAddress.mockResolvedValue(session());
  api.listPaymentMethods.mockResolvedValue([COD, BANK]);
  useCartStore.setState({ cartId: "cart-1", lines: [line], promotions: null, syncing: false });
});
afterEach(() => vi.useRealTimers());

const HIDDEN_TEXT = "cod isn’t available for this order. Please choose another way to pay.";

async function ready() {
  const { result } = renderHook(() => useCheckout(), { wrapper });
  await waitFor(() => expect(result.current.status).toBe("ready"));
  await waitFor(() => expect(result.current.selectedPaymentId).toBe("zpm-cod"));
  return result;
}
const offered = (result: Awaited<ReturnType<typeof ready>>) =>
  result.current.paymentMethods.map((each) => each.providerCode);

describe("a rule hides the chosen payment method", () => {
  it("it is no longer chosen, nothing takes its place, and the page says so; it comes back when offered again", async () => {
    const result = await ready();
    api.listPaymentMethods.mockResolvedValue([BANK]);
    await act(async () => result.current.adoptSession(session(["cod"])));

    await waitFor(() => expect(offered(result)).toEqual(["bank_transfer"]));
    expect(result.current.selectedPaymentId).toBeNull();
    expect(result.current.errorMsg).toBe(HIDDEN_TEXT);
    expect(api.selectPaymentMethod).not.toHaveBeenCalled();
    expect(result.current.allPaymentHidden).toBe(false);

    api.listPaymentMethods.mockResolvedValue([COD, BANK]);
    await act(async () => result.current.adoptSession(session()));
    await waitFor(() => expect(result.current.selectedPaymentId).toBe("zpm-cod"));
    expect(result.current.errorMsg).toBeNull();
  });

  it("choosing another way to pay clears the message", async () => {
    const result = await ready();
    api.listPaymentMethods.mockResolvedValue([BANK]);
    await act(async () => result.current.adoptSession(session(["cod"])));
    await waitFor(() => expect(result.current.errorMsg).toBe(HIDDEN_TEXT));
    await act(async () => result.current.choosePayment("zpm-bank_transfer"));
    expect(result.current.errorMsg).toBeNull();
    expect(result.current.selectedPaymentId).toBe("zpm-bank_transfer");
  });

  it("another method is hidden: the choice stays and is not saved again", async () => {
    const result = await ready();
    api.listPaymentMethods.mockResolvedValue([COD]);
    await act(async () => result.current.adoptSession(session(["bank_transfer"])));
    await waitFor(() => expect(offered(result)).toEqual(["cod"]));
    expect(result.current.selectedPaymentId).toBe("zpm-cod");
    expect(result.current.errorMsg).toBeNull();
    expect(api.selectPaymentMethod).not.toHaveBeenCalled();
  });

  it("every method is hidden: the payment section says so, not a second message", async () => {
    const result = await ready();
    api.listPaymentMethods.mockResolvedValue([]);
    await act(async () => result.current.adoptSession(session(["cod", "bank_transfer"])));
    await waitFor(() => expect(result.current.allPaymentHidden).toBe(true));
    expect(result.current.errorMsg).toBeNull();
    expect(result.current.selectedPaymentId).toBeNull();
  });

  it("the order's address hides it: said before anything is saved, checked or placed", async () => {
    const result = await ready();
    api.selectCheckoutMethods.mockClear();
    api.listPaymentMethods.mockResolvedValue([BANK]);
    api.setCheckoutAddress.mockResolvedValue(session(["cod"]));
    await act(async () => {
      expect(await result.current.submitCheckout(values)).toBeNull();
    });
    expect(result.current.status).toBe("ready");
    expect(result.current.errorMsg).toBe(HIDDEN_TEXT);
    expect(offered(result)).toEqual(["bank_transfer"]);
    for (const call of ["selectCheckoutMethods", "validateCheckout", "placeOrder"] as const)
      expect(api[call]).not.toHaveBeenCalled();
  });

  it("the order's address goes after a region or city still on its way", async () => {
    const result = await ready();
    const calls: string[] = [];
    let arrive = () => {};
    api.setCheckoutPlace.mockImplementation(() => new Promise((resolve) => {
      arrive = () => { calls.push("place"); resolve(session()); };
    }));
    api.setCheckoutAddress.mockImplementation(async () => { calls.push("address"); return session(["cod"]); });
    await act(async () => { void result.current.sendPlace({ city: "Hatta" }); });
    let submitted: Promise<unknown> = Promise.resolve();
    await act(async () => { submitted = result.current.submitCheckout(values); });
    expect(calls).toEqual([]);
    await act(async () => { arrive(); await submitted; });
    expect(calls).toEqual(["place", "address"]);
  });
});

describe("telling the server where the order goes", () => {
  const EMPTY: AddressFields = { fullName: "", phone: "", address1: "", city: "", emirate: "" };
  type Props = { shipping: AddressFields; now: CheckoutSessionResponse; ready?: boolean };
  const sendPlace = vi.fn();
  const show = (first: CheckoutSessionResponse) => {
    vi.useFakeTimers();
    sendPlace.mockReset().mockResolvedValue(true);
    return renderHook(
      ({ shipping, now, ready: isReady = true }: Props) =>
        useDeliveryPlace({ session: now, ready: isReady, shipping, parts: {}, countryCode: "AE", sendPlace }),
      { initialProps: { shipping: EMPTY, now: first } as Props },
    );
  };
  const pause = () => act(async () => vi.advanceTimersByTimeAsync(PLACE_PAUSE_MS + 10));

  it("once, after the last key press, and only the place", async () => {
    const now = session();
    const { rerender } = show(now);
    await pause();
    expect(sendPlace).not.toHaveBeenCalled();
    for (const city of ["H", "Ha", "Hat", "Hatta"]) {
      rerender({ shipping: { ...EMPTY, fullName: "Q", address1: "Street", emirate: "Dubai", city }, now });
      await act(async () => vi.advanceTimersByTimeAsync(100));
    }
    await pause();
    expect(sendPlace.mock.calls).toEqual([[{ countryCode: "AE", province: "Dubai", city: "Hatta" }]]);
    // Other fields, or a session read again, ask nothing.
    rerender({ shipping: { ...EMPTY, fullName: "Q Two", emirate: "Dubai", city: "Hatta " }, now: session() });
    await pause();
    expect(sendPlace).toHaveBeenCalledTimes(1);
    // A new session does not know it yet.
    rerender({ shipping: { ...EMPTY, emirate: "Dubai", city: "Hatta" }, now: session([], { checkoutSessionId: "sess-2" }) });
    await pause();
    expect(sendPlace).toHaveBeenCalledTimes(2);
  });

  it("never in a market without a rule about places, nor while the order is being placed", async () => {
    const none = session([], { paymentRules: null });
    const { rerender } = show(none);
    const shipping = { ...EMPTY, emirate: "Dubai", city: "Hatta" };
    rerender({ shipping, now: none });
    await pause();
    rerender({ shipping, now: session([], { paymentRules: { hidden: [], dependsOnPlace: false } }) });
    await pause();
    rerender({ shipping, now: session(), ready: false });
    await pause();
    expect(sendPlace).not.toHaveBeenCalled();
  });

  it("an address given before for this bag is replaced as a whole; the same place is not sent", async () => {
    const saved = { fullName: "Q", phone: "+971500000101", email: "shopper@example.test", address1: "Old street", city: "Dubai", province: "Dubai", countryCode: "AE" };
    const now = session([], { savedAddress: { shipping: saved, billing: null } });
    const { rerender } = show(now);
    const typed = { ...EMPTY, fullName: "Q", phone: "050", address1: "Old street", emirate: "Dubai", city: "Dubai" };
    rerender({ shipping: typed, now });
    await pause();
    expect(sendPlace).not.toHaveBeenCalled();
    rerender({ shipping: { ...typed, address1: "New street", emirate: "Sharjah", city: "Sharjah" }, now });
    await pause();
    expect(sendPlace.mock.calls).toEqual([[
      { fullName: "Q", phone: "+971500000101", email: "shopper@example.test", address1: "New street", city: "Sharjah", province: "Sharjah", countryCode: "AE" },
    ]]);
  });

  it("one that did not arrive is sent again with the next change", async () => {
    const now = session();
    const { rerender } = show(now);
    sendPlace.mockResolvedValueOnce(false);
    rerender({ shipping: { ...EMPTY, city: "Hatta" }, now });
    await pause();
    rerender({ shipping: { ...EMPTY, city: "" }, now });
    await pause();
    rerender({ shipping: { ...EMPTY, city: "Hatta" }, now });
    await pause();
    expect(sendPlace).toHaveBeenCalledTimes(2);
  });
});
