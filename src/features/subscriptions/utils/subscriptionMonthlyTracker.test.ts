import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
  boxRefunded,
  boxStage,
  boxStatus,
  boxSteps,
  boxStillComing,
  buildSubscriptionMonths,
  subscriptionCheckoutOrderPresentation,
  subscriptionCheckoutShowsPaymentForm,
  subscriptionOrderTrackHref,
} from "./subscriptionMonthlyTracker";
import { aCycle } from "../testing/subscriptionAnswers";
import { customerOrderStatusDisplay, type CustomerOrderState } from "@/features/orders/utils/orderStatus";
import { getTranslator } from "@/lib/i18n/messages";

/** The server's customer view of a box's order (verification V23). */
const cs = (
  progressStep: 0 | 1 | 2 | 3 | 4 | null,
  stopped: "CANCELLED" | "REFUND_PENDING" | "REFUNDED" | "REVIEW" | "FAILED" | "OTHER" | null = null,
) => ({ progressStep, stopped, active: progressStep !== null && progressStep < 4, payable: false, primaryAction: "VIEW" as const, note: null });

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
    expect(months[0]?.delivery).toBe("ORDERED");
    expect(months[0]?.orderState).toEqual(cs(1));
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

  it("carries the box's order state as the server sent it, and none for a skipped or unordered month", () => {
    const months = buildSubscriptionMonths({
      mode: "QUEUE",
      status: "ACTIVE",
      billingEnabled: true,
      nextBillingAt: null,
      queue,
      cycles: [
        aCycle({ cycleNumber: 1, status: "PAID", orderId: "order-1", orderNumber: "UAE-1", customerState: cs(3), shipmentStatus: "DELIVERED" }),
        aCycle({ cycleNumber: 2, status: "PAID" }),
        aCycle({ cycleNumber: 3, status: "SKIPPED", orderId: "order-3", customerState: cs(1) }),
      ],
    });
    // A parcel status alone never makes a box delivered: only the order's state does.
    expect(months[0]?.orderState).toEqual(cs(3));
    expect(boxStage(months[0]!)).toBe("WITH_COURIER");
    expect(months[1]?.delivery).toBe("ORDER_PENDING");
    expect(months[1]?.orderState).toBeNull();
    expect(months[2]?.delivery).toBe("NOT_CREATED");
    expect(months[2]?.orderState).toBeNull();
    expect(months[3]?.delivery).toBe("NOT_CREATED");
  });

  /** Every state the server can send for an order, steps and stops, and one waiting for payment. */
  const EVERY_STATE: Array<[string, CustomerOrderState]> = [
    ...([0, 1, 2, 3, 4] as const).map((step): [string, CustomerOrderState] => [`step ${step}`, cs(step)]),
    ...(["CANCELLED", "REFUND_PENDING", "REFUNDED", "REVIEW", "FAILED", "OTHER"] as const).map(
      (stop): [string, CustomerOrderState] => [stop, cs(null, stop)],
    ),
    ["payable", { ...cs(0), payable: true }],
  ];

  // A third language with it (the multilingual rule): no locale is special-cased.
  it.each(["en", "ar", "fr"] as const)("words an ordered box exactly as its order page does, in %s (J-UX3 root, S1)", async (locale) => {
    const t = await getTranslator(locale);
    for (const [, state] of EVERY_STATE) {
      const order = customerOrderStatusDisplay(state, t);
      expect(boxStatus({ delivery: "ORDERED", orderState: state }, t)).toEqual({ label: order.label, tone: order.tone });
    }
    expect(boxStatus({ delivery: "ORDER_PENDING", orderState: null }, t)).toBeNull();
    expect(boxStatus({ delivery: "NOT_CREATED", orderState: null }, t)).toBeNull();
  });

  it("reads a box's stage from its order's status: being prepared is never with the courier (J-UX3)", () => {
    const stage = (state: CustomerOrderState) => boxStage({ delivery: "ORDERED", orderState: state });
    expect(stage(cs(0))).toBe("PREPARING");
    expect(stage(cs(1))).toBe("PREPARING");
    expect(stage(cs(2))).toBe("PREPARING");
    expect(stage(cs(3))).toBe("WITH_COURIER");
    expect(stage(cs(4))).toBe("DELIVERED");
    expect(stage(cs(null, "REVIEW"))).toBe("ON_HOLD");
    for (const stop of ["CANCELLED", "REFUND_PENDING", "REFUNDED", "FAILED", "OTHER"] as const) {
      expect(stage(cs(null, stop))).toBe("OFF_PATH");
    }
    // Ordered, with no state in the answer: nothing is known past placed.
    expect(boxStage({ delivery: "ORDERED", orderState: null })).toBe("PREPARING");
    expect(boxStatus({ delivery: "ORDERED", orderState: null })?.label).toBe("Placed");
    expect(boxStage({ delivery: "ORDER_PENDING", orderState: null })).toBeNull();
    expect(boxStage({ delivery: "NOT_CREATED", orderState: null })).toBeNull();
  });

  it("never shows a cancelled, refunded, failed or undelivered box as still coming (V23)", () => {
    const coming = (state: CustomerOrderState) => boxStillComing({ delivery: "ORDERED", orderState: state });
    expect(coming(cs(1))).toBe(true);
    expect(coming(cs(3))).toBe(true);
    expect(coming(cs(null, "REVIEW"))).toBe(true);
    expect(coming(cs(4))).toBe(false);
    for (const stop of ["CANCELLED", "REFUND_PENDING", "REFUNDED", "FAILED", "OTHER"] as const) {
      expect(coming(cs(null, stop))).toBe(false);
    }
    expect(boxStillComing({ delivery: "ORDER_PENDING", orderState: null })).toBe(false);
  });

  it("lights the card's steps from the order's tracker step, in the order tracker's words (S2)", () => {
    const lit = (row: Parameters<typeof boxSteps>[0]) => boxSteps(row).map((step) => step.on);
    expect(boxSteps({ payment: "PAID", delivery: "ORDERED", orderState: cs(1) }).map((step) => step.key)).toEqual([
      "subs.step.paid",
      "orders.step.preparing",
      "orders.step.shipped",
      "orders.step.delivered",
    ]);
    expect(lit({ payment: "UPCOMING", delivery: "NOT_CREATED", orderState: null })).toEqual([false, false, false, false]);
    expect(lit({ payment: "PAID", delivery: "ORDER_PENDING", orderState: null })).toEqual([true, false, false, false]);
    expect(lit({ payment: "PAID", delivery: "ORDERED", orderState: cs(1) })).toEqual([true, false, false, false]);
    expect(lit({ payment: "PAID", delivery: "ORDERED", orderState: cs(2) })).toEqual([true, true, false, false]);
    expect(lit({ payment: "PAID", delivery: "ORDERED", orderState: cs(3) })).toEqual([true, true, true, false]);
    expect(lit({ payment: "PAID", delivery: "ORDERED", orderState: cs(4) })).toEqual([true, true, true, true]);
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
    expect(boxRefunded({ delivery: "NOT_CREATED", orderState: null })).toBe(false);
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
      fulfillmentLabel: "Confirmed",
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
