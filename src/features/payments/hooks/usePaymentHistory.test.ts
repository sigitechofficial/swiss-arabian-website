import { describe, expect, it } from "vitest";
import type { OrderSummaryApi } from "@/features/account/api/customerOrders.service";
import { orderNeedsPaying } from "./usePaymentHistory";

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
