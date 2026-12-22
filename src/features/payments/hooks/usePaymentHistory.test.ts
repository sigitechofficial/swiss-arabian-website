import { describe, expect, it } from "vitest";
import type { OrderSummaryApi } from "@/features/account/api/customerOrders.service";
import { DUE_ON_DELIVERY, orderNeedsPaying, paymentFilterOf, shopperPaymentStatus } from "./usePaymentHistory";

describe("shopper payment status", () => {
  it("an order paid on delivery and not collected yet is due on delivery, not paid", () => {
    const status = shopperPaymentStatus({ paymentStatus: "AUTHORIZED", paymentDueOnDelivery: true });
    expect(status).toBe(DUE_ON_DELIVERY);
    expect(paymentFilterOf(status)).toBe("pending");
  });

  it("a card payment held on the card still reads paid", () => {
    const status = shopperPaymentStatus({ paymentStatus: "AUTHORIZED", paymentDueOnDelivery: false });
    expect(status).toBe("AUTHORIZED");
    expect(paymentFilterOf(status)).toBe("paid");
  });

  it("once collected, the order is paid", () => {
    expect(paymentFilterOf(shopperPaymentStatus({ paymentStatus: "PAID", paymentDueOnDelivery: false }))).toBe("paid");
  });
});

/** "Pay now" on the payments page follows the backend's order state, like the orders list. */
describe("orderNeedsPaying", () => {
  const order = (payable: boolean, status = "PAYMENT_PENDING") =>
    ({
      status,
      paymentStatus: "PENDING",
      customerState: {
        progressStep: 0,
        stopped: null,
        active: true,
        payable,
        primaryAction: payable ? "PAY" : "VIEW",
      },
    }) as unknown as OrderSummaryApi;

  it("offers paying when the order state says it is payable", () => {
    expect(orderNeedsPaying(order(true))).toBe(true);
  });

  it("does not, whatever the old status field says, when it is not", () => {
    expect(orderNeedsPaying(order(false, "PAYMENT_PENDING"))).toBe(false);
  });
});
