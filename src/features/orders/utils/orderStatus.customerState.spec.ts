import { describe, expect, it } from "vitest";
import type { MessageKey, Translator } from "@/lib/i18n/messages";
import { customerOrderStatusDisplay, type CustomerOrderState } from "./orderStatus";

// The key stands in for the words: the test checks which wording each state picks.
const t = ((key: MessageKey) => key) as unknown as Translator;
const state = (over: Partial<CustomerOrderState>): CustomerOrderState => ({
  progressStep: null,
  stopped: null,
  active: false,
  payable: false,
  primaryAction: "VIEW",
  ...over,
});

describe("customerOrderStatusDisplay (order state split: the server's customer state, never the raw status)", () => {
  it("asks for payment while it is owed", () => {
    expect(customerOrderStatusDisplay(state({ progressStep: 0, payable: true }), t)).toEqual({
      label: "orders.status.PAYMENT_PENDING",
      tone: "warning",
      headline: "orders.headline.PAYMENT_PENDING",
    });
  });

  it("names the tracker step, with its headline", () => {
    expect(customerOrderStatusDisplay(state({ progressStep: 2 }), t)).toMatchObject({
      label: "orders.step.preparing",
      headline: "orders.headline.preparing",
    });
    expect(customerOrderStatusDisplay(state({ progressStep: 3 }), t).headline).toBe("orders.headline.onTheWay");
    expect(customerOrderStatusDisplay(state({ progressStep: 4 }), t)).toMatchObject({
      label: "orders.step.delivered",
      tone: "success",
    });
  });

  it("says why an order left the delivery path", () => {
    expect(customerOrderStatusDisplay(state({ stopped: "REFUND_PENDING" }), t)).toMatchObject({
      label: "orders.status.REFUND_PENDING",
      headline: "orders.headline.REFUND_PENDING",
    });
    expect(customerOrderStatusDisplay(state({ stopped: "REVIEW" }), t).label).toBe("orders.status.MANUAL_REVIEW");
    expect(customerOrderStatusDisplay(state({}), t)).toMatchObject({
      label: "orders.status.NOT_DELIVERED",
      headline: "orders.headline.notDelivered",
    });
  });
});
