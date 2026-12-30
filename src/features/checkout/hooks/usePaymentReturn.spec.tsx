import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  poll: vi.fn(),
  startPayment: vi.fn(),
  clear: vi.fn(),
  status: vi.fn(),
}));

// One router for every render, as Next's is.
vi.mock("next/navigation", () => {
  const router = { replace: mocks.replace, push: mocks.push };
  return { useRouter: () => router };
});
vi.mock("../api/orders.service", () => ({
  pollUntilPaymentSettles: mocks.poll,
  getPaymentStatus: mocks.status,
  isPaidStatus: (status: string | null | undefined) => ["PAID", "AUTHORIZED"].includes((status ?? "").toUpperCase()),
}));
vi.mock("../utils/checkoutSession", () => ({
  clearPaymentState: mocks.clear,
  getStoredOrderId: () => "stored-order",
  getStoredOrderNumber: () => "SP-1001",
  getStoredPaymentMethodId: () => "pm",
  getStoredPaymentProviderCode: () => "stripe",
  getStoredZonePaymentMethodId: () => "zpm",
  incrementPayAttempt: vi.fn(),
  storeOrderId: vi.fn(),
}));
vi.mock("../utils/startPayment", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/startPayment")>()),
  startPayment: mocks.startPayment,
}));

import { ApiClientError } from "@/lib/api/apiError";
import { PaymentGatewayError } from "../utils/startPayment";
import { usePaymentRetry, useSettlePayment } from "./usePaymentReturn";

const NOT_PAYABLE = new ApiClientError(409, { code: "ORDER_NOT_PAYABLE", message: "no" } as never);

beforeEach(() => {
  Object.values(mocks).forEach((m) => m.mockReset());
});

describe("useSettlePayment", () => {
  it("waits without an order, then polls once and opens the confirmation when paid", async () => {
    mocks.poll.mockResolvedValue({ success: true, status: "PAID" });
    const { result, rerender } = renderHook(({ id }) => useSettlePayment(id), { initialProps: { id: null as string | null } });
    expect(mocks.poll).not.toHaveBeenCalled();
    rerender({ id: "o1" });
    await waitFor(() => expect(result.current).toEqual({ kind: "paid" }));
    rerender({ id: "o1" });
    expect(mocks.poll).toHaveBeenCalledTimes(1);
    expect(mocks.clear).toHaveBeenCalled();
    expect(mocks.replace).toHaveBeenCalledWith("/order-confirmation/o1");
  });

  it("reports a terminal failure or a timeout without redirecting", async () => {
    mocks.poll.mockResolvedValue({ success: false, status: "DECLINED" });
    const failed = renderHook(() => useSettlePayment("o2"));
    await waitFor(() => expect(failed.result.current).toEqual({ kind: "failed", status: "DECLINED" }));
    mocks.poll.mockResolvedValue({ success: false, status: "TIMEOUT" });
    const timeout = renderHook(() => useSettlePayment("o3"));
    await waitFor(() => expect(timeout.result.current).toEqual({ kind: "timeout" }));
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});

describe("usePaymentRetry", () => {
  beforeEach(() => {
    mocks.status.mockResolvedValue({ orderPaymentStatus: "PENDING" });
  });

  it("never offers a retry on an order that is already paid: it goes to its confirmation (D135)", async () => {
    mocks.status.mockResolvedValue({ orderPaymentStatus: "PAID" });
    mocks.replace.mockClear();
    const { result } = renderHook(() => usePaymentRetry({ queryOrderId: null, storedOrderId: "stored-order", gatewayReason: false }));
    expect(result.current.canRetry).toBe(false);
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith(expect.stringContaining("/order-confirmation/stored-order")));
    expect(result.current.canRetry).toBe(false);
    mocks.startPayment.mockClear();
    await act(() => result.current.retry());
    expect(mocks.startPayment).not.toHaveBeenCalled();
  });

  it("an order whose bank transfer may be on its way is not paid again: it opens its bank details (ST-22)", async () => {
    mocks.status.mockResolvedValue({ orderPaymentStatus: "PENDING", payments: [{ providerCode: "bank_transfer", status: "INITIATED" }] });
    const { result } = renderHook(() => usePaymentRetry({ queryOrderId: "o", storedOrderId: null, gatewayReason: false }));
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/order-confirmation/o"));
    expect(result.current.canRetry).toBe(false);
  });

  it("offers another try once the transfer was cancelled", async () => {
    mocks.status.mockResolvedValue({ orderPaymentStatus: "PENDING", payments: [{ providerCode: "bank_transfer", status: "CANCELLED" }] });
    const { result } = renderHook(() => usePaymentRetry({ queryOrderId: "o", storedOrderId: null, gatewayReason: false }));
    await waitFor(() => expect(result.current.canRetry).toBe(true));
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("a cancelled payment is closed: no retry is offered (Azure dev 2026-12-23)", async () => {
    mocks.status.mockResolvedValue({ orderPaymentStatus: "CANCELLED" });
    const { result } = renderHook(() => usePaymentRetry({ queryOrderId: "o", storedOrderId: null, gatewayReason: false }));
    await waitFor(() => expect(result.current.closed).toBe(true));
    expect(result.current.canRetry).toBe(false);
    await act(() => result.current.retry());
    expect(mocks.startPayment).not.toHaveBeenCalled();
  });

  it.each([
    ["CANCELLED", true, 0],
    ["PENDING", true, 0],
    ["PAID", false, 1],
  ])("the server refuses to take a payment and the order now reads %s", async (status, closed, left) => {
    const { result } = renderHook(() => usePaymentRetry({ queryOrderId: "o", storedOrderId: null, gatewayReason: false }));
    await waitFor(() => expect(result.current.canRetry).toBe(true));
    mocks.startPayment.mockRejectedValue(NOT_PAYABLE);
    mocks.status.mockResolvedValue({ orderPaymentStatus: status });
    await act(() => result.current.retry());
    expect(result.current.closed).toBe(closed);
    expect(result.current.canRetry).toBe(false);
    expect(result.current.error).toBeNull();
    expect(mocks.replace).toHaveBeenCalledTimes(left);
  });

  it("uses the stored order's methods and its number", async () => {
    mocks.startPayment.mockResolvedValue(undefined);
    const { result } = renderHook(() => usePaymentRetry({ queryOrderId: null, storedOrderId: "stored-order", gatewayReason: false }));
    expect(result.current.orderNumber).toBe("SP-1001");
    await waitFor(() => expect(result.current.canRetry).toBe(true));
    await act(() => result.current.retry());
    expect(mocks.startPayment).toHaveBeenCalledWith("stored-order", expect.any(Function), {
      zonePaymentMethodId: "zpm",
      paymentMethodId: "pm",
      providerCode: "stripe",
    });
  });

  it("opens with the gateway error and classifies retry failures", async () => {
    const { result } = renderHook(() => usePaymentRetry({ queryOrderId: "other", storedOrderId: "stored-order", gatewayReason: true }));
    expect(result.current.error).toEqual({ kind: "gateway" });
    expect(result.current.orderNumber).toBeNull();
    await waitFor(() => expect(result.current.canRetry).toBe(true));
    mocks.startPayment.mockRejectedValue(new PaymentGatewayError());
    await act(() => result.current.retry());
    expect(mocks.startPayment).toHaveBeenCalledWith("other", expect.any(Function), {});
    expect(result.current.error).toEqual({ kind: "gateway" });
    mocks.startPayment.mockRejectedValue(new Error("boom"));
    await act(() => result.current.retry());
    expect(result.current.error).toEqual({ kind: "other", message: null });
    expect(result.current.retrying).toBe(false);
  });

  describe("after \"Try again\" was pressed (startNow)", () => {
    const start = (startNow = true) =>
      renderHook(() => usePaymentRetry({ queryOrderId: "o", storedOrderId: null, gatewayReason: false, startNow }));

    beforeEach(() => window.history.replaceState(null, "", "/checkout/payment/cancel?orderId=o&retry=1"));

    it("opens the payment by itself, once, and takes the mark off the address so Back does not pay again", async () => {
      mocks.startPayment.mockResolvedValue({ kind: "redirect" });
      const { result, rerender } = start();
      expect(result.current.opening).toBe(true);
      expect(mocks.startPayment).not.toHaveBeenCalled();
      await waitFor(() => expect(mocks.startPayment).toHaveBeenCalledTimes(1));
      rerender();
      expect(mocks.startPayment).toHaveBeenCalledTimes(1);
      expect(window.location.search).toBe("?orderId=o");
      expect(result.current.opening).toBe(true);
    });

    it("never opens it without the mark", async () => {
      const { result } = start(false);
      await waitFor(() => expect(result.current.canRetry).toBe(true));
      expect(result.current.opening).toBe(false);
      expect(mocks.startPayment).not.toHaveBeenCalled();
    });

    it("never takes a payment for an order that is paid or cancelled", async () => {
      mocks.status.mockResolvedValue({ orderPaymentStatus: "PAID" });
      start();
      await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/order-confirmation/o"));
      mocks.status.mockResolvedValue({ orderPaymentStatus: "CANCELLED" });
      const { result } = start();
      await waitFor(() => expect(result.current.closed).toBe(true));
      expect(result.current.opening).toBe(false);
      expect(mocks.startPayment).not.toHaveBeenCalled();
    });

    it("a payment that could not open gives the page back, with the reason and the button", async () => {
      mocks.startPayment.mockRejectedValue(new PaymentGatewayError());
      const { result } = start();
      await waitFor(() => expect(result.current.error).toEqual({ kind: "gateway" }));
      expect(result.current.opening).toBe(false);
      expect(result.current.retrying).toBe(false);
      expect(result.current.canRetry).toBe(true);
      expect(mocks.startPayment).toHaveBeenCalledTimes(1);
    });

    it("coming back from the payment page shows the buttons, not a page still opening", async () => {
      mocks.startPayment.mockResolvedValue({ kind: "redirect" });
      const { result } = start();
      await waitFor(() => expect(mocks.startPayment).toHaveBeenCalledTimes(1));
      act(() => void window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
      expect(result.current.opening).toBe(false);
      expect(result.current.retrying).toBe(false);
      expect(mocks.startPayment).toHaveBeenCalledTimes(1);
    });
  });
});
