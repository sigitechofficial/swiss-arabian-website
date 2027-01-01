import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ shipping: vi.fn(), payment: vi.fn() }));
vi.mock("@/lib/analytics/googleEvents", async (original) => ({
  ...(await original<object>()),
  googleAddShippingInfo: h.shipping,
  googleAddPaymentInfo: h.payment,
}));

import type { CheckoutSessionResponse } from "../types/checkout";
import { reportCheckoutStep } from "./checkoutStepEvents";

const session = (id: string) =>
  ({
    checkoutSessionId: id,
    currency: "AED",
    items: [{ sku: "A1", quantity: "2", unitPriceEstimate: "10.00" }],
    totalsEstimate: { total: "35.00" },
    promotions: { applied: [{ kind: "COUPON", code: "EID10" }] },
  }) as unknown as CheckoutSessionResponse;

beforeEach(() => {
  vi.clearAllMocks();
  h.shipping.mockReturnValue(true);
  h.payment.mockReturnValue(true);
});

describe("checkout steps for Google", () => {
  it("send a step once per checkout and method, and another method again", () => {
    reportCheckoutStep("shipping", session("s1"), "STANDARD");
    reportCheckoutStep("shipping", session("s1"), "STANDARD");
    reportCheckoutStep("shipping", session("s1"), "EXPRESS");
    expect(h.shipping).toHaveBeenCalledTimes(2);
    expect(h.shipping).toHaveBeenNthCalledWith(
      1,
      [{ sku: "A1", name: undefined, quantity: 2, unitPrice: 10 }],
      { value: 35, currency: "AED", coupons: ["EID10"] },
      "STANDARD",
    );
  });

  it("try again later when Google may not be told yet, and never break the checkout", () => {
    h.payment.mockReturnValueOnce(false);
    reportCheckoutStep("payment", session("s2"), "COD");
    h.payment.mockImplementationOnce(() => {
      throw new Error("blocked");
    });
    expect(() => reportCheckoutStep("payment", session("s2"), "COD")).not.toThrow();
    reportCheckoutStep("payment", session("s2"), "COD");
    expect(h.payment).toHaveBeenCalledTimes(3);
  });
});
