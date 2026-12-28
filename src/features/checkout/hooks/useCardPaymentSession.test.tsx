import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../api/orders.service", () => ({ getOrder: () => new Promise(() => {}), initiatePayment: vi.fn() }));
vi.mock("@/lib/i18n/useLocaleRouter", () => ({ useLocaleRouter: () => ({ replace: vi.fn() }) }));

import { initiatePayment } from "../api/orders.service";
import { clearStoredOrder, storeOrderId } from "../utils/checkoutSession";
import { startPayment } from "../utils/startPayment";
import { useCardPaymentSession } from "./useCardPaymentSession";

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

const open = (provider: "stripe" | "paymob") =>
  renderHook(() => useCardPaymentSession(provider), { wrapper }).result.current;

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe.each(["stripe", "paymob"] as const)("the %s card page, opened again in its tab", (provider) => {
  beforeEach(async () => {
    vi.mocked(initiatePayment).mockResolvedValue({
      providerCode: provider,
      paymentAction: "INLINE_CARD",
      clientSecret: "secret-a",
      metadata: { publishableKey: "pk", publicKey: "pk" },
      warnings: [],
    } as never);
    storeOrderId("order-a");
    await startPayment("order-a", vi.fn());
  });

  it("pays the order its card form belongs to, not one placed in another tab since", () => {
    storeOrderId("order-b");
    expect(open(provider)).toMatchObject({ clientSecret: "secret-a", orderId: "order-a" });
  });

  it("still opens after another tab finished its own payment", () => {
    clearStoredOrder();
    expect(open(provider)).toMatchObject({ orderId: "order-a", expired: false });
  });
});
