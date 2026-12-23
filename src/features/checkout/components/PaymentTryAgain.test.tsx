import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  params: new URLSearchParams(),
  push: vi.fn(),
  returnToCheckout: vi.fn(),
  startPayment: vi.fn(),
  status: vi.fn(),
}));

vi.mock("next/navigation", () => {
  const router = { push: state.push, replace: vi.fn() };
  return { useSearchParams: () => state.params, usePathname: () => "/checkout/payment/cancel", useRouter: () => router };
});
vi.mock("../api/orders.service", () => ({
  pollUntilPaymentSettles: async () => ({ success: false, status: "DECLINED" }),
  getPaymentStatus: state.status,
  isPaidStatus: (status: string) => status === "PAID",
}));
vi.mock("../utils/checkoutSession", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/checkoutSession")>()),
  getStoredOrderId: () => "order-1",
}));
vi.mock("../utils/returnToCheckout", () => ({ returnToCheckout: state.returnToCheckout }));
vi.mock("../utils/startPayment", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/startPayment")>()),
  startPayment: state.startPayment,
}));

import { PaymentCancelView } from "./PaymentCancelView";
import { PaymentSuccessView } from "./PaymentSuccessView";
import { TelrReturnView } from "./TelrReturnView";
import { PaymentGatewayError } from "../utils/startPayment";

beforeEach(() => {
  state.params = new URLSearchParams();
  [state.push, state.returnToCheckout, state.startPayment, state.status].forEach((m) => m.mockReset());
  state.status.mockResolvedValue({ orderPaymentStatus: "FAILED" });
});

describe.each([
  ["Telr", TelrReturnView],
  ["card", PaymentSuccessView],
] as const)("a declined %s payment", (_name, View) => {
  it("tries again in one click, or goes back to checkout for another method", async () => {
    state.returnToCheckout.mockResolvedValue({ kind: "checkout" });
    render(<View />);
    const again = await screen.findByRole("link", { name: /try again/i });
    expect(again).toHaveAttribute("href", expect.stringContaining("/checkout/payment/cancel?orderId=order-1&retry=1"));
    fireEvent.click(screen.getByRole("button", { name: /another/i }));
    await waitFor(() => expect(state.push).toHaveBeenCalledWith("/checkout"));
    expect(state.returnToCheckout).toHaveBeenCalledWith("order-1", { declined: false, provider: null });
  });
});

describe("the page Try again opens", () => {
  beforeEach(() => {
    state.params = new URLSearchParams("orderId=order-1&retry=1");
  });

  it("opens the payment itself, with no second button", async () => {
    state.startPayment.mockResolvedValue({ kind: "redirect" });
    render(<PaymentCancelView />);
    expect(screen.queryByRole("button", { name: /retry payment/i })).toBeNull();
    await waitFor(() => expect(state.startPayment).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("button", { name: /retry payment/i })).toBeNull();
  });

  it("offers both ways on when the payment cannot open", async () => {
    state.startPayment.mockRejectedValue(new PaymentGatewayError());
    render(<PaymentCancelView />);
    expect(await screen.findByRole("button", { name: /retry payment/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /another/i })).toBeEnabled();
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(state.startPayment).toHaveBeenCalledTimes(1);
  });
});
