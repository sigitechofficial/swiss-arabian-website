import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WalletOrderPlacementProvider, type PlaceWalletOrder } from "../context/WalletOrderPlacement";
import { placeOrderInTime, useStripeWalletPayment, WALLET_ORDER_LIMIT_MS } from "./useStripeWalletPayment";
import { notePaymentStarted } from "../utils/paymentStarted";

/**
 * Apple Pay / Google Pay (Stripe) confirmed before the order exists (Azure dev 2026-12-14: the
 * wallet's confirmation was dropped, then the card form's checks stopped the order; both times
 * Apple said "Payment Not Completed"). The wallet asks the checkout page directly for its order.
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

const inCheckout = (placeOrder: PlaceWalletOrder | null) =>
  function CheckoutPage({ children }: { children: ReactNode }) {
    return <WalletOrderPlacementProvider value={placeOrder}>{children}</WalletOrderPlacementProvider>;
  };
const walletEvent = () => ({ paymentFailed: vi.fn() });

describe("useStripeWalletPayment", () => {
  beforeEach(() => {
    confirm.mockReset().mockResolvedValue({ type: "success" });
    vi.stubGlobal("location", { ...window.location, replace });
    replace.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("with no order yet, the checkout places it and the same wallet confirmation pays it", async () => {
    const placeOrder = vi.fn(async () => {
      notePaymentStarted("order-9");
      return "order-9";
    });
    const { result } = renderHook(() => useStripeWalletPayment({ orderId: "" }), { wrapper: inCheckout(placeOrder) });
    const event = walletEvent();
    await act(() => result.current.pay(event as never));
    expect(placeOrder).toHaveBeenCalledTimes(1);
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ expressCheckoutConfirmEvent: event }));
    expect(event.paymentFailed).not.toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith(expect.stringContaining("/order-confirmation/order-9"));
  });

  it("when no order could be placed, the wallet sheet is told the payment failed (never left to time out)", async () => {
    const placeOrder = vi.fn().mockResolvedValue(null);
    const { result } = renderHook(() => useStripeWalletPayment({ orderId: "" }), { wrapper: inCheckout(placeOrder) });
    const event = walletEvent();
    await act(() => result.current.pay(event as never));
    expect(event.paymentFailed).toHaveBeenCalledWith({ reason: "fail" });
    expect(confirm).not.toHaveBeenCalled();
  });

  it("placing the order throwing is a failed payment too", async () => {
    const placeOrder = vi.fn().mockRejectedValue(new Error("network"));
    const { result } = renderHook(() => useStripeWalletPayment({ orderId: "" }), { wrapper: inCheckout(placeOrder) });
    const event = walletEvent();
    await act(() => result.current.pay(event as never));
    expect(event.paymentFailed).toHaveBeenCalledWith({ reason: "fail" });
    expect(confirm).not.toHaveBeenCalled();
  });

  it("outside a checkout page (nothing can place the order) the sheet fails at once", async () => {
    const { result } = renderHook(() => useStripeWalletPayment({ orderId: "" }), { wrapper: inCheckout(null) });
    const event = walletEvent();
    await act(() => result.current.pay(event as never));
    expect(event.paymentFailed).toHaveBeenCalledWith({ reason: "fail" });
  });

  it("an order already placed is paid directly", async () => {
    const placeOrder = vi.fn();
    notePaymentStarted("order-3");
    const { result } = renderHook(() => useStripeWalletPayment({ orderId: "order-3" }), {
      wrapper: inCheckout(placeOrder),
    });
    await act(() => result.current.pay(walletEvent() as never));
    expect(placeOrder).not.toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith(expect.stringContaining("/order-confirmation/order-3"));
  });
});

describe("placeOrderInTime", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("resolves with the placed order", async () => {
    await expect(placeOrderInTime(() => Promise.resolve("order-1"))).resolves.toBe("order-1");
  });

  it("gives up before Apple Pay does", async () => {
    const placed = placeOrderInTime(() => new Promise(() => {}));
    await vi.advanceTimersByTimeAsync(WALLET_ORDER_LIMIT_MS);
    await expect(placed).resolves.toBeNull();
    expect(WALLET_ORDER_LIMIT_MS).toBeLessThan(30_000);
  });
});
