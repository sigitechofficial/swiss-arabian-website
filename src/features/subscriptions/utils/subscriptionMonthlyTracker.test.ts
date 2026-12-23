import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
  boxRefunded,
  boxStage,
  boxStageLabelKey,
  boxStillComing,
  buildSubscriptionMonths,
  subscriptionCheckoutOrderPresentation,
  subscriptionCheckoutShowsPaymentForm,
  subscriptionOrderTrackHref,
} from "./subscriptionMonthlyTracker";
import { aCycle } from "../testing/subscriptionAnswers";

/** The server's customer view of a box's order (verification V23). */
const cs = (
  progressStep: 0 | 1 | 2 | 3 | 4 | null,
  stopped: "CANCELLED" | "REFUND_PENDING" | "REFUNDED" | "REVIEW" | "FAILED" | "OTHER" | null = null,
) => ({ progressStep, stopped, active: progressStep !== null && progressStep < 4, payable: false, primaryAction: "VIEW" as const });

const queue = [
  { variantId: "v1", sku: "VPEA107501", name: "First", position: 1, quantity: 1 },
  { variantId: "v2", sku: "VORA141201", name: "Second", position: 2, quantity: 1 },
];

describe("subscription monthly tracker", () => {
  it("hides the Stripe form only after a confirmed activation", () => {
    expect(subscriptionCheckoutShowsPaymentForm({ paymentState: "SUCCESS", status: "ACTIVE" })).toBe(false);
    expect(subscriptionCheckoutShowsPaymentForm({ paymentState: "SUCCESS", status: "PENDING_ACTIVATION" })).toBe(true);
    expect(subscriptionCheckoutShowsPaymentForm({ paymentState: "PROCESSING", status: "ACTIVE" })).toBe(true);
  });

  it("reuses the order confirmation styles and does not invent an order number", () => {
    const success = readFileSync(resolve("src/features/subscriptions/components/SubscriptionCheckoutSuccess.tsx"), "utf8");
    const checkout = readFileSync(resolve("src/features/subscriptions/components/SubscriptionCheckoutPageView.tsx"), "utf8");
    const retail = readFileSync(resolve("src/features/checkout/components/OrderConfirmationView.tsx"), "utf8");
    const rules = readFileSync(resolve("src/features/subscriptions/utils/subscriptionMonthlyTracker.ts"), "utf8");
    expect(success).toContain("ocHero");
    expect(success).toContain("ocTitle");
    expect(success).toContain("subs.success.trackFirst");
    expect(rules).toContain("subs.success.orderNotConfirmed");
    expect(rules).toContain("subs.success.orderProcessing");
    expect(success).not.toContain("PaymentElement");
    expect(checkout).toContain("SubscriptionCheckoutSuccess");
    expect(checkout).toContain("subscriptionCheckoutSucceeded");
    expect(checkout).not.toContain("OrderConfirmationView");
    expect(retail).toContain("track.trackOrder");
    expect(retail).not.toContain("SubscriptionCheckoutSuccess");
  });

  it("shows a confirmed order number and tracking link only when the backend sent one", () => {
    expect(subscriptionOrderTrackHref({})).toBeNull();
    expect(subscriptionOrderTrackHref({ orderId: "order-1" })).toBe("/account/orders/order-1#tracking");
    const months = buildSubscriptionMonths({
      mode: "QUEUE",
      status: "ACTIVE",
      billingEnabled: true,
      nextBillingAt: "2026-11-23T06:03:16.354Z",
      queue,
      cycles: [
        aCycle({ cycleNumber: 1, status: "PAID", orderId: "order-1", orderNumber: "UAE-1", customerState: cs(1) }),
      ],
    });
    expect(months[0]?.orderNumber).toBe("UAE-1");
    expect(months[0]?.payment).toBe("PAID");
    expect(months[0]?.delivery).toBe("PROCESSING");
    expect(months[0]?.trackHref).toBe("/account/orders/order-1#tracking");
    expect(months[1]?.orderNumber).toBeNull();
    expect(months[1]?.trackHref).toBeNull();
    expect(months[1]?.payment).toBe("UPCOMING");
  });

  it("keeps months without a saved cycle upcoming and does not invent billing dates", () => {
    const months = buildSubscriptionMonths({
      mode: "QUEUE",
      status: "ACTIVE",
      billingEnabled: true,
      nextBillingAt: "2026-11-23T06:03:16.354Z",
      queue,
      cycles: [],
    });
    expect(months[0]?.payment).toBe("UPCOMING");
    expect(months[0]?.orderNumber).toBeNull();
    expect(months[0]?.trackHref).toBeNull();
    expect(months[0]?.billingDate).toBe("2026-11-23T06:03:16.354Z");
    expect(months[1]?.fragrance).toBe("Second");
    expect(months[1]?.payment).toBe("UPCOMING");
    expect(months[1]?.billingDate).toBeNull();
    expect(months.filter((row) => row.payment === "PAID")).toHaveLength(0);
  });

  it("follows the queue and uses only the pinned surprise months", () => {
    const surprise = buildSubscriptionMonths({
      mode: "SURPRISE",
      status: "ACTIVE",
      billingEnabled: true,
      nextBillingAt: null,
      queue: [],
      surpriseSchedule: {
        scheduleVersionId: "hidden",
        versionNumber: 1,
        audience: "MEN",
        pinned: true,
        allocated: false,
        provisional: true,
        repeatsAfterMonth12: false,
        months: [{ position: 1, variantId: "v1", productId: "p1", sku: "MONTH-1", name: null, imageUrl: null }],
      },
    });
    expect(surprise[0]?.fragrance).toBe("MONTH-1");
    expect(surprise[1]?.fragrance).toBeNull();
    expect(surprise[11]?.payment).toBe("UPCOMING");
  });

  it("maps shipment separately from payment and does not mark a paid order as shipped", () => {
    const paid = buildSubscriptionMonths({
      mode: "QUEUE",
      status: "ACTIVE",
      billingEnabled: true,
      nextBillingAt: null,
      queue,
      cycles: [aCycle({ cycleNumber: 1, status: "PAID", orderId: "order-1", orderNumber: "UAE-1", customerState: cs(1) })],
    });
    expect(paid[0]?.delivery).not.toBe("SHIPPED");
    expect(paid[0]?.delivery).not.toBe("DELIVERED");

    const shipped = buildSubscriptionMonths({
      mode: "QUEUE",
      status: "ACTIVE",
      billingEnabled: true,
      nextBillingAt: null,
      queue,
      cycles: [aCycle({ cycleNumber: 1, status: "PAID", orderId: "order-1", orderNumber: "UAE-1", customerState: cs(3) })],
    });
    expect(shipped[0]?.delivery).toBe("SHIPPED");
    expect(shipped[0]?.payment).toBe("PAID");

    const delivered = buildSubscriptionMonths({
      mode: "QUEUE",
      status: "ACTIVE",
      billingEnabled: true,
      nextBillingAt: null,
      queue,
      cycles: [aCycle({ cycleNumber: 1, status: "PAID", orderId: "order-1", orderNumber: "UAE-1", customerState: cs(4), shipmentStatus: "DELIVERED" })],
    });
    expect(delivered[0]?.delivery).toBe("DELIVERED");
    expect(paid[0]?.delivery).toBe("PROCESSING");
  });

  it("says Delivered only when the courier delivered the box, and says why a box left the path (V23)", () => {
    const delivery = (customerState: ReturnType<typeof cs>, shipmentStatus: string | null = null) =>
      buildSubscriptionMonths({
        mode: "QUEUE",
        status: "ACTIVE",
        billingEnabled: true,
        nextBillingAt: null,
        queue,
        cycles: [aCycle({ cycleNumber: 1, status: "PAID", orderId: "order-1", orderNumber: "UAE-1", customerState, shipmentStatus })],
      })[0]?.delivery;

    // Handed to the courier (the old rule read fulfilled as delivered).
    expect(delivery(cs(3), "IN_TRANSIT")).toBe("SHIPPED");
    expect(delivery(cs(4), "DELIVERED")).toBe("DELIVERED");
    expect(delivery(cs(null, "CANCELLED"))).toBe("CANCELLED");
    expect(delivery(cs(null, "REFUNDED"))).toBe("REFUNDED");
    expect(delivery(cs(null, "REFUND_PENDING"))).toBe("CANCELLED");
    expect(delivery(cs(null, "OTHER"))).toBe("NOT_DELIVERED");
    expect(delivery(cs(null, "REVIEW"))).toBe("MANUAL_REVIEW");
    // A parcel status alone never makes a box delivered: only the order's state does.
    expect(delivery(cs(3), "DELIVERED")).toBe("SHIPPED");
  });

  it("reads a box's stage from its customer state alone: being prepared is never with the courier (J-UX3)", () => {
    expect(boxStage({ orderId: "o1", delivery: "PROCESSING" })).toBe("PREPARING");
    expect(boxStage({ orderId: "o1", delivery: "ORDER_PENDING" })).toBe("PREPARING");
    expect(boxStage({ orderId: "o1", delivery: "MANUAL_REVIEW" })).toBe("PREPARING");
    expect(boxStage({ orderId: "o1", delivery: "SHIPPED" })).toBe("WITH_COURIER");
    expect(boxStage({ orderId: "o1", delivery: "DELIVERED" })).toBe("DELIVERED");
    expect(boxStage({ orderId: "o1", delivery: "REFUNDED" })).toBe("OFF_PATH");
    expect(boxStage({ orderId: null, delivery: "NOT_CREATED" })).toBeNull();
    // The chip and the current-box card take their words from the same stage.
    expect(boxStageLabelKey({ delivery: "PROCESSING" }, "PREPARING")).toBe("subs.tracker.notDelivered");
    expect(boxStageLabelKey({ delivery: "SHIPPED" }, "WITH_COURIER")).toBe("subs.text.shipped");
    expect(boxStageLabelKey({ delivery: "REFUNDED" }, "OFF_PATH")).toBe("subs.text.boxRefunded");
  });

  it("never shows a cancelled, refunded or undelivered box as on its way (V23)", () => {
    expect(boxStillComing({ orderId: "o1", delivery: "SHIPPED" })).toBe(true);
    expect(boxStillComing({ orderId: "o1", delivery: "PROCESSING" })).toBe(true);
    expect(boxStillComing({ orderId: "o1", delivery: "DELIVERED" })).toBe(false);
    expect(boxStillComing({ orderId: "o1", delivery: "CANCELLED" })).toBe(false);
    expect(boxStillComing({ orderId: "o1", delivery: "REFUNDED" })).toBe(false);
    expect(boxStillComing({ orderId: "o1", delivery: "NOT_DELIVERED" })).toBe(false);
    expect(boxStillComing({ orderId: null, delivery: "PROCESSING" })).toBe(false);
  });

  it("reads a box as refunded only once its order is fully refunded; its month stays a paid cycle", () => {
    const month = (customerState: ReturnType<typeof cs>) =>
      buildSubscriptionMonths({
        mode: "QUEUE",
        status: "ACTIVE",
        billingEnabled: true,
        nextBillingAt: null,
        queue,
        cycles: [aCycle({ cycleNumber: 1, status: "PAID", orderId: "order-1", orderNumber: "UAE-1", customerState })],
      })[0]!;

    const refunded = month(cs(null, "REFUNDED"));
    // The backend has no refunded cycle status: the page reads the box, not the cycle.
    expect(refunded.payment).toBe("PAID");
    expect(boxRefunded(refunded)).toBe(true);
    // Delivered (a return may be in progress), a refund still to come, a cancelled order: not refunded.
    expect(boxRefunded(month(cs(4)))).toBe(false);
    expect(boxRefunded(month(cs(null, "REFUND_PENDING")))).toBe(false);
    expect(boxRefunded(month(cs(null, "CANCELLED")))).toBe(false);
    expect(boxRefunded(month(cs(3)))).toBe(false);
    // A month still to come has no box at all.
    expect(boxRefunded({ delivery: "NOT_CREATED" })).toBe(false);
  });

  it("names a charged month by what it held, also a fragrance from the wider pool (U127)", () => {
    const months = buildSubscriptionMonths({
      mode: "QUEUE",
      status: "ACTIVE",
      billingEnabled: true,
      nextBillingAt: null,
      queue,
      cycles: [
        aCycle({ cycleNumber: 1, status: "PAID", sku: "MOUD104403", name: "MANGO OUD" }),
        aCycle({ cycleNumber: 2, status: "PAID", sku: "NO-NAME" }),
      ],
    });
    expect(months[0]?.fragrance).toBe("MANGO OUD");
    // Without a name from the backend the planned name still beats the bare code.
    expect(months[1]?.fragrance).toBe("Second");
  });

  it("uses the saved cycle fragrance and only links a confirmed order", () => {
    const months = buildSubscriptionMonths({
      mode: "QUEUE",
      status: "ACTIVE",
      billingEnabled: true,
      nextBillingAt: null,
      queue,
      cycles: [{
        cycleNumber: 1,
        status: "PAID",
        sku: "SAVED-SKU",
        orderId: "order-1",
        orderNumber: "UAE-MVKKD8WD-8EA655",
        customerState: cs(1),
        trackingNumber: "TRK1",
        trackingUrl: "https://track.example/TRK1",
      }],
    });
    expect(months[0]?.fragrance).toBe("First");
    expect(months[0]?.orderNumber).toBe("UAE-MVKKD8WD-8EA655");
    expect(months[0]?.trackingNumber).toBe("TRK1");
    expect(months[0]?.trackingUrl).toBe("https://track.example/TRK1");
    expect(months[1]?.fragrance).toBe("Second");
    expect(months[1]?.payment).toBe("UPCOMING");

    expect(subscriptionCheckoutOrderPresentation({
      orderState: "CONFIRMED",
      orderId: "order-1",
      orderNumber: "UAE-MVKKD8WD-8EA655",
      customerState: cs(1),
    })).toEqual({
      orderLabel: "UAE-MVKKD8WD-8EA655",
      fulfillmentLabel: "Processing",
      trackHref: "/account/orders/order-1#tracking",
    });
    expect(subscriptionCheckoutOrderPresentation({ orderState: "PENDING" })).toEqual({
      orderLabel: "Payment successful — Order processing",
      fulfillmentLabel: null,
      trackHref: null,
    });
    expect(subscriptionCheckoutOrderPresentation({ orderState: "NONE", orderNumber: "UAE-FAKE" }).trackHref).toBeNull();
    expect(subscriptionCheckoutOrderPresentation({ orderState: "NONE" }).orderLabel).toBe("Not confirmed on this page");
  });
});
