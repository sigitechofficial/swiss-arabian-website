import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import type { CheckoutSessionResponse } from "../types/checkout";
import { useCheckout } from "./useCheckout";
import { setStripeServerUpdate } from "../utils/inlineCardState";

/**
 * Tester 2026-12-12: when the checkout total changed, the card form was prepared again and a card the
 * shopper had typed was lost. With a Stripe form open, the open session takes the new total inside
 * Stripe's runServerUpdate (same client secret): the form stays. Otherwise the form says so once.
 */

const createCheckoutFromCart = vi.hoisted(() => vi.fn());
const listDeliveryMethods = vi.hoisted(() => vi.fn());
const openInlineForm = vi.hoisted(() => vi.fn());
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
  openInlineForm,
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
  const total = String(100 * lineIds.length);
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
    selectedPaymentMethod: { providerCode: "stripe" } as never,
    selectedDeliveryMethod: null,
    validationIssues: [],
    totalsEstimate: { subtotal: total, discount: "0.00", shipping: "0.00", tax: "0.00", total, amountPayable: total },
    currency: "AED",
    expiresAt: null,
    validation: { isValid: true, status: "VALID" },
  };
}

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const form = (secret: string, extra: Record<string, unknown> = {}) => ({
  ready: true,
  provider: "stripe",
  correlationId: `c-${secret}`,
  clientSecret: secret,
  publishableKey: "pk_test",
  providerReference: "cs_1",
  accountId: "acc-1",
  ...extra,
});

beforeEach(() => {
  localStorage.clear();
  createCheckoutFromCart.mockReset();
  cancelCheckout.mockReset();
  openInlineForm.mockReset();
  listDeliveryMethods.mockReset().mockResolvedValue([]);
  setStripeServerUpdate(null);
  useCartStore.setState({ cartId: "cart-uae", lines: [line("line-1")], totals: null, promotions: null, syncing: false });
});

async function addLine(result: { current: ReturnType<typeof useCheckout> }) {
  await act(async () => {
    useCartStore.setState({ syncing: true });
  });
  await act(async () => {
    useCartStore.setState({ syncing: false, lines: [line("line-1"), line("line-2")] });
  });
  await waitFor(() => expect(result.current.session?.items).toHaveLength(2));
}

describe("the card form when the checkout total changes", () => {
  it("keeps an open Stripe form: the new total goes through runServerUpdate, same client secret", async () => {
    createCheckoutFromCart.mockResolvedValueOnce(sessionWith(["line-1"])).mockResolvedValueOnce(sessionWith(["line-1", "line-2"]));
    openInlineForm.mockResolvedValueOnce(form("secret-1")).mockResolvedValueOnce(form("secret-1", { amountUpdated: true }));
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(result.current.inlinePayment?.clientSecret).toBe("secret-1"));
    const runServerUpdate = vi.fn(async (run: () => Promise<unknown>) => {
      await run();
      return true;
    });
    setStripeServerUpdate(runServerUpdate);

    await addLine(result);
    await waitFor(() => expect(openInlineForm).toHaveBeenCalledTimes(2));
    expect(runServerUpdate).toHaveBeenCalledTimes(1);
    expect(result.current.inlinePayment?.clientSecret).toBe("secret-1");
    expect(result.current.inlinePayment?.reopenedForNewTotal).toBeUndefined();
  });

  // Audit 2026-12-24: store credit (a gift card, points) changes what is left to pay, not the total.
  // The form was not prepared again, so the card was charged for the part already paid.
  it("gives the open form the new amount when store credit changes only what is left to pay", async () => {
    const before = sessionWith(["line-1"]);
    const withCredit = { ...before, totalsEstimate: { ...before.totalsEstimate, amountPayable: "40.00" } };
    createCheckoutFromCart.mockResolvedValueOnce(before);
    openInlineForm.mockResolvedValueOnce(form("secret-1")).mockResolvedValueOnce(form("secret-1", { amountUpdated: true }));
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(result.current.inlinePayment?.clientSecret).toBe("secret-1"));
    const runServerUpdate = vi.fn(async (run: () => Promise<unknown>) => {
      await run();
      return true;
    });
    setStripeServerUpdate(runServerUpdate);

    await act(async () => {
      await result.current.adoptSession(withCredit);
    });
    await waitFor(() => expect(openInlineForm).toHaveBeenCalledTimes(2));
    expect(runServerUpdate).toHaveBeenCalledTimes(1);
    expect(result.current.inlinePayment?.clientSecret).toBe("secret-1");
  });

  it("opens a new form when the session could not take the total, and says so once", async () => {
    createCheckoutFromCart.mockResolvedValueOnce(sessionWith(["line-1"])).mockResolvedValueOnce(sessionWith(["line-1", "line-2"]));
    openInlineForm.mockResolvedValueOnce(form("secret-1")).mockResolvedValueOnce(form("secret-2"));
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(result.current.inlinePayment?.clientSecret).toBe("secret-1"));
    // Stripe's form is not mounted here: no runServerUpdate.

    await addLine(result);
    await waitFor(() => expect(result.current.inlinePayment?.clientSecret).toBe("secret-2"));
    expect(result.current.inlinePayment?.reopenedForNewTotal).toBe(true);
  });
});
