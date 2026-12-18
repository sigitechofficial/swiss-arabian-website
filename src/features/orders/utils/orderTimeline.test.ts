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
});
