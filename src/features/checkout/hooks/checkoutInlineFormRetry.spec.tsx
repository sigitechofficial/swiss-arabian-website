import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import type { CheckoutSessionResponse } from "../types/checkout";
import { useCheckout } from "./useCheckout";
import { setStripeServerUpdate } from "../utils/inlineCardState";
import { ApiClientError } from "@/lib/api/apiError";
import {
  CARD_FORM_AUTO_RETRY_MS,
  INLINE_FORM_REQUEST_TIMEOUT_MS,
  resetCardFormReports,
} from "../utils/cardFormIssue";

/**
 * Owner, Azure dev 2026-12-18: the card form must never wait silently. Our inline-form call that
 * fails (a replica going away: 503, a reset connection) is repeated by itself with back-off; one
 * that hangs is given up after INLINE_FORM_REQUEST_TIMEOUT_MS; `ready: false` says why.
 */

const createCheckoutFromCart = vi.hoisted(() => vi.fn());
const listDeliveryMethods = vi.hoisted(() => vi.fn());
const openInlineForm = vi.hoisted(() => vi.fn());
const listPaymentMethods = vi.hoisted(() => vi.fn());
const selectPaymentMethod = vi.hoisted(() => vi.fn());
const sendCardFormEvent = vi.hoisted(() => vi.fn(async () => undefined));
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
  sendCardFormEvent,
  listPaymentMethods,
  // Answers with the session the page already has.
  selectCheckoutMethods: vi.fn(
    async () => createCheckoutFromCart.mock.results.at(-1)?.value,
  ),
  selectDeliveryMethod: vi.fn(),
  selectPaymentMethod,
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
    items: lineIds.map((id) => ({
      cartItemId: id,
      sku: "SKU",
      productId: null,
      variantId: null,
      quantity: "1",
      unitPriceEstimate: "100",
      lineSubtotalEstimate: "100",
    })),
    priceSnapshots: [],
    inventorySnapshots: [],
    selectedPaymentMethod: { providerCode: "stripe" } as never,
    selectedDeliveryMethod: null,
    validationIssues: [],
    totalsEstimate: {
      subtotal: total,
      discount: "0.00",
      shipping: "0.00",
      tax: "0.00",
      total,
      amountPayable: total,
    },
    currency: "AED",
    expiresAt: null,
    validation: { isValid: true, status: "VALID" },
  };
}

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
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
  listPaymentMethods.mockReset().mockResolvedValue([]);
  selectPaymentMethod.mockReset();
  setStripeServerUpdate(null);
  sendCardFormEvent.mockClear();
  resetCardFormReports();
  useCartStore.setState({
    cartId: "cart-uae",
    lines: [line("line-1")],
    totals: null,
    promotions: null,
    syncing: false,
  });
});

describe("the card form's session request", () => {
  it("a 503 (replica going away) is repeated by itself: the form comes, nothing is said, the recovery is logged", async () => {
    createCheckoutFromCart.mockResolvedValueOnce(sessionWith(["line-1"]));
    openInlineForm
      .mockRejectedValueOnce(
        new ApiClientError(503, { code: "SHOP_UNREACHABLE" }),
      )
      .mockResolvedValueOnce(form("secret-1"));
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(openInlineForm).toHaveBeenCalledTimes(1));
    expect(result.current.inlineFormFailed).toBe(false);
    await waitFor(
      () => expect(result.current.inlinePayment?.clientSecret).toBe("secret-1"),
      {
        timeout: CARD_FORM_AUTO_RETRY_MS[0] + 2000,
      },
    );
    expect(result.current.inlineFormIssue).toBeNull();
    expect(sendCardFormEvent).toHaveBeenCalledWith(
      "sess-1",
      expect.objectContaining({
        stage: "session",
        reason: "server",
        outcome: "retrying",
        attempt: 0,
      }),
    );
    expect(sendCardFormEvent).toHaveBeenCalledWith(
      "sess-1",
      expect.objectContaining({
        reason: "server",
        outcome: "recovered",
        attempt: 1,
      }),
    );
  });

  it("gives every call a timeout signal, and after the retries says it failed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      createCheckoutFromCart.mockResolvedValueOnce(sessionWith(["line-1"]));
      openInlineForm.mockRejectedValue(
        new DOMException("timed out", "TimeoutError"),
      );
      const { result } = renderHook(() => useCheckout(), { wrapper });
      await waitFor(() => expect(openInlineForm).toHaveBeenCalledTimes(1));
      const signal = openInlineForm.mock.calls[0][2]?.signal as AbortSignal;
      expect(signal).toBeInstanceOf(AbortSignal);
      expect(INLINE_FORM_REQUEST_TIMEOUT_MS).toBeLessThanOrEqual(15_000);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(
          CARD_FORM_AUTO_RETRY_MS[0] + CARD_FORM_AUTO_RETRY_MS[1] + 100,
        );
      });
      await waitFor(() => expect(result.current.inlineFormFailed).toBe(true));
      expect(openInlineForm).toHaveBeenCalledTimes(3);
      expect(result.current.inlineFormIssue).toEqual({
        reason: "timeout",
        kind: "failed",
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("ready:false with no account in this market: said at once (no retry), as card payment not available", async () => {
    createCheckoutFromCart.mockResolvedValueOnce(sessionWith(["line-1"]));
    openInlineForm.mockResolvedValue({ ready: false, reason: "no_account" });
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(result.current.inlineFormFailed).toBe(true));
    expect(openInlineForm).toHaveBeenCalledTimes(1);
    expect(result.current.inlineFormIssue).toEqual({
      reason: "no_account",
      kind: "unavailable",
    });
  });

  it("a ready answer without the provider's key is refused (it would wait for good) and retried", async () => {
    createCheckoutFromCart.mockResolvedValueOnce(sessionWith(["line-1"]));
    openInlineForm
      .mockResolvedValueOnce(form("secret-1", { publishableKey: undefined }))
      .mockResolvedValueOnce(form("secret-2"));
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(
      () => expect(result.current.inlinePayment?.clientSecret).toBe("secret-2"),
      {
        timeout: CARD_FORM_AUTO_RETRY_MS[0] + 2000,
      },
    );
  });

  it("Try again starts a fresh request after the failure", async () => {
    createCheckoutFromCart.mockResolvedValueOnce(sessionWith(["line-1"]));
    openInlineForm
      .mockResolvedValueOnce({ ready: false, reason: "no_account" })
      .mockResolvedValueOnce(form("secret-1"));
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(result.current.inlineFormFailed).toBe(true));
    act(() => result.current.retryInlineForm());
    await waitFor(() =>
      expect(result.current.inlinePayment?.clientSecret).toBe("secret-1"),
    );
    expect(result.current.inlineFormFailed).toBe(false);
  });
});

// UAE-G1181 part 2: the card form does not wait for the payment-method save (866 ms locally: it
// re-prices the checkout). The pick goes with the card-prep call; the backend checks it as the save does.
describe("the card form follows the shopper's pick", () => {
  const method = (id: string, providerCode: string, isDefault = false) => ({
    zonePaymentMethodId: id,
    paymentMethodId: `pm-${id}`,
    providerCode,
    methodCode: "card",
    displayName: "Card",
    isDefault,
    isEnabled: true,
  });

  it("asks for the picked method's form while its save has not answered", async () => {
    createCheckoutFromCart.mockResolvedValueOnce(sessionWith(["line-1"]));
    listPaymentMethods.mockResolvedValue([
      method("zpm-stripe", "stripe", true),
      method("zpm-paymob", "paymob"),
    ]);
    openInlineForm.mockImplementation(
      async (
        _id: string,
        _url: string,
        options: { zonePaymentMethodId?: string },
      ) =>
        options?.zonePaymentMethodId === "zpm-paymob"
          ? form("secret-pm", {
              provider: "paymob",
              publicKey: "are_pk_test_1",
              publishableKey: undefined,
            })
          : form("secret-1"),
    );
    // The save never answers: the form must not wait for it.
    selectPaymentMethod.mockImplementation(() => new Promise(() => undefined));
    const { result } = renderHook(() => useCheckout(), { wrapper });
    await waitFor(() => expect(result.current.paymentMethods).toHaveLength(2));
    await act(async () => {
      void result.current.choosePayment("zpm-paymob");
    });
    await waitFor(() =>
      expect(openInlineForm).toHaveBeenCalledWith(
        "sess-1",
        expect.any(String),
        expect.objectContaining({ zonePaymentMethodId: "zpm-paymob" }),
      ),
    );
    await waitFor(() =>
      expect(result.current.inlinePayment?.clientSecret).toBe("secret-pm"),
    );
    expect(result.current.inlinePayment?.provider).toBe("paymob");
    expect(selectPaymentMethod).toHaveBeenCalledWith("sess-1", "pm-zpm-paymob");
  });
});
