import { describe, expect, it } from "vitest";
import { DUE_ON_DELIVERY, paymentFilterOf, shopperPaymentStatus } from "./usePaymentHistory";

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
