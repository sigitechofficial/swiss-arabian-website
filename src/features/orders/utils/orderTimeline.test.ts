import { describe, expect, it } from "vitest";
import { customerOrderTimeline } from "./orderStatus";

describe("customerOrderTimeline", () => {
  it("does not show a cancelled order as being prepared", () => {
    const labels = customerOrderTimeline([
      { eventType: "ORDER_CREATED", title: "Order created", occurredAt: "2026-12-18T08:54:57Z" },
      { eventType: "CANCELLED", title: "Order cancelled", occurredAt: "2026-12-18T08:55:08Z" },
      {
        eventType: "FULFILLMENT_STATUS_CHANGED",
        title: "Fulfillment readiness blocked",
        occurredAt: "2026-12-18T08:55:09Z",
      },
    ]).map((entry) => entry.label);
    expect(labels).toEqual(["Order placed", "Order cancelled"]);
  });

  it("leaves out status lines written for staff", () => {
    const labels = customerOrderTimeline([
      { eventType: "SHIPMENT_UPDATED", title: "Shipment in transit", occurredAt: "2026-12-18T09:12:01Z" },
      { eventType: "STATUS_CHANGED", title: "Order status changed to IN_TRANSIT", occurredAt: "2026-12-18T09:12:02Z" },
      { eventType: "STATUS_CHANGED", title: "Bag returned to the shopper", occurredAt: "2026-12-18T09:12:03Z" },
    ]).map((entry) => entry.label);
    expect(labels).toEqual(["On the way"]);
  });

  it("does not call the order cancelled when only some items left it", () => {
    const label = (title: string) =>
      customerOrderTimeline([{ eventType: "CANCELLED", title, occurredAt: "2026-12-24T08:23:00Z" }])[0]?.label;
    expect(label("Items cancelled")).toBe("Some items cancelled");
    expect(label("Items removed by staff")).toBe("Some items cancelled");
    expect(label("Order cancelled")).toBe("Order cancelled");
  });

  it("says plainly that the money went back", () => {
    const label = (title: string) =>
      customerOrderTimeline([{ eventType: "PAYMENT_STATUS_CHANGED", title, occurredAt: "2026-12-22T21:54:40Z" }])[0]?.label;
    expect(label("Order fully refunded")).toBe("Refunded");
    expect(label("Order partially refunded")).toBe("Partly refunded");
  });

  it("leaves out the shop's own payment and processing steps (owner, 2027-01-01)", () => {
    const labels = customerOrderTimeline([
      { eventType: "ORDER_CREATED", title: "Order created", occurredAt: "2027-01-01T09:53:00Z" },
      { eventType: "PAYMENT_STATUS_CHANGED", title: "Payment initiated", occurredAt: "2027-01-01T09:53:01Z" },
      { eventType: "PAYMENT_STATUS_CHANGED", title: "Payment confirmed", occurredAt: "2027-01-01T09:53:02Z" },
      { eventType: "CANCELLATION_WINDOW_STARTED", title: "Cancellation window started", occurredAt: "2027-01-01T09:53:03Z" },
      { eventType: "PAYMENT_STATUS_CHANGED", title: "Payment failed", occurredAt: "2027-01-01T09:53:04Z" },
    ]).map((entry) => entry.label);
    expect(labels).toEqual(["Order placed", "Payment failed"]);
  });
});
