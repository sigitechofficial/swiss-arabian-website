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

  it("says plainly that the money went back", () => {
    const label = (title: string) =>
      customerOrderTimeline([{ eventType: "PAYMENT_STATUS_CHANGED", title, occurredAt: "2026-12-22T21:54:40Z" }])[0]?.label;
    expect(label("Order fully refunded")).toBe("Refunded");
    expect(label("Order partially refunded")).toBe("Partly refunded");
  });
});
