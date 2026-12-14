import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CHECKOUT_SUBMIT_ENDED_EVENT,
  PLACE_ORDER_FOR_PAYMENT_LIMIT_MS,
  placeOrderForPayment,
} from "./useInlinePaymobCard";

/**
 * Apple Pay / Google Pay (Stripe) confirmed before the order exists (Azure dev 2026-12-14: the
 * order was placed but the wallet's confirmation was dropped, so Apple said "Payment Not Completed").
 */
const confirm = vi.hoisted(() => vi.fn());
const updatePhoneNumber = vi.hoisted(() => vi.fn());
const updateBillingAddress = vi.hoisted(() => vi.fn());
vi.mock("@stripe/react-stripe-js/checkout", () => ({
  useCheckoutElements: () => ({
    type: "success",
    checkout: { confirm, updatePhoneNumber, updateBillingAddress, email: null },
  }),
}));
const replace = vi.fn();

const sayPayNow = (orderId: string) =>
  window.setTimeout(() => window.dispatchEvent(new CustomEvent("sa-inline-pay", { detail: { orderId } })), 0);
const saySubmitEnded = () => window.dispatchEvent(new CustomEvent(CHECKOUT_SUBMIT_ENDED_EVENT));

describe("placeOrderForPayment", () => {
  let form: HTMLFormElement;
  beforeEach(() => {
    vi.useFakeTimers();
    form = document.createElement("form");
    form.id = "checkout-form";
    form.requestSubmit = vi.fn();
    document.body.append(form);
  });
  afterEach(() => {
    form.remove();
    vi.useRealTimers();
  });

  it("submits the checkout and resolves with the placed order (pay-now arrives a tick after the submit ends)", async () => {
    const placed = placeOrderForPayment();
    expect(form.requestSubmit).toHaveBeenCalledTimes(1);
    sayPayNow("order-1");
    saySubmitEnded();
    await vi.runAllTimersAsync();
    await expect(placed).resolves.toBe("order-1");
  });

  it("a submit that ends without placing an order resolves null", async () => {
    const placed = placeOrderForPayment();
    saySubmitEnded();
    await vi.runAllTimersAsync();
    await expect(placed).resolves.toBeNull();
  });

  it("no answer at all resolves null within the limit (before Apple Pay gives up)", async () => {
    const placed = placeOrderForPayment();
    await vi.advanceTimersByTimeAsync(PLACE_ORDER_FOR_PAYMENT_LIMIT_MS);
    await expect(placed).resolves.toBeNull();
    expect(PLACE_ORDER_FOR_PAYMENT_LIMIT_MS).toBeLessThan(30_000);
  });
});

describe("useStripeWalletPayment", () => {
  beforeEach(() => {
    confirm.mockReset().mockResolvedValue({ type: "success" });
    vi.stubGlobal("location", { ...window.location, replace });
    replace.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  const walletEvent = () => ({ paymentFailed: vi.fn() });

  it("with no order yet, places it and pays it with the same wallet confirmation", async () => {
    const { useStripeWalletPayment } = await import("./useStripeWalletPayment");
    const placeOrder = vi.fn().mockResolvedValue("order-9");
    const { result } = renderHook(() => useStripeWalletPayment({ orderId: "", placeOrder }));
    const event = walletEvent();
    await act(() => result.current.pay(event as never));
    expect(placeOrder).toHaveBeenCalledTimes(1);
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ expressCheckoutConfirmEvent: event }));
    expect(event.paymentFailed).not.toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith(expect.stringContaining("/order-confirmation/order-9"));
  });

  it("when no order could be placed, the wallet sheet is told the payment failed (never left to time out)", async () => {
    const { useStripeWalletPayment } = await import("./useStripeWalletPayment");
    const placeOrder = vi.fn().mockResolvedValue(null);
    const { result } = renderHook(() => useStripeWalletPayment({ orderId: "", placeOrder }));
    const event = walletEvent();
    await act(() => result.current.pay(event as never));
    expect(event.paymentFailed).toHaveBeenCalledWith({ reason: "fail" });
    expect(confirm).not.toHaveBeenCalled();
  });

  it("an order already placed is paid directly", async () => {
    const { useStripeWalletPayment } = await import("./useStripeWalletPayment");
    const placeOrder = vi.fn();
    const { result } = renderHook(() => useStripeWalletPayment({ orderId: "order-3", placeOrder }));
    await act(() => result.current.pay(walletEvent() as never));
    expect(placeOrder).not.toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith(expect.stringContaining("/order-confirmation/order-3"));
  });
});
