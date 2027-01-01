import { describe, expect, it } from "vitest";
import type { MessageKey, Translator } from "@/lib/i18n/messages";
import {
  customerOrderNote,
  customerOrderStatus,
  customerOrderStatusDisplay,
  orderProgressStepStates,
  stoppedOrderKind,
  stoppedOrderMessage,
  type CustomerOrderState,
} from "./orderStatus";

// The key stands in for the words: the test checks which wording each state picks.
const t = ((key: MessageKey) => key) as unknown as Translator;
const state = (over: Partial<CustomerOrderState>): CustomerOrderState => ({
  progressStep: null,
  stopped: null,
  active: false,
  payable: false,
  primaryAction: "VIEW",
  note: null,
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
    expect(customerOrderStatusDisplay(state({ progressStep: 3, active: true }), t).headline).toBe("orders.headline.onTheWay");
    // A closed order shipped with no proof of delivery (verification V1): shipped, not on its way.
    expect(customerOrderStatusDisplay(state({ progressStep: 3, active: false }), t).headline).toBe("orders.headline.shipped");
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

describe("customerOrderStatus (the one status decision both brands word)", () => {
  it("puts payment first, then why it stopped, then the step", () => {
    expect(customerOrderStatus(state({ progressStep: 2, payable: true }))).toEqual({ kind: "PAYMENT_PENDING", tone: "warning" });
    expect(customerOrderStatus(state({ stopped: "CANCELLED", payable: true })).kind).toBe("PAYMENT_PENDING");
    expect(customerOrderStatus(state({ stopped: "REFUND_PENDING" }))).toEqual({ kind: "REFUND_PENDING", tone: "warning" });
    expect(customerOrderStatus(state({ stopped: "CANCELLED" }))).toEqual({ kind: "CANCELLED", tone: "danger" });
    expect(customerOrderStatus(state({}))).toEqual({ kind: "OTHER", tone: "muted" });
  });

  it("an order on its way to be paid by bank transfer waits for payment, with nothing to press (ST-22)", () => {
    const waiting = state({ progressStep: 0, active: true, note: "AWAITING_TRANSFER" });
    expect(customerOrderStatus(waiting)).toMatchObject({ kind: "PAYMENT_PENDING", tone: "warning" });
    expect(customerOrderNote(waiting, t)).toEqual({ label: "orders.note.AWAITING_TRANSFER", tone: "warning" });
  });

  it("names each tracker step with its tone", () => {
    expect([0, 1, 2, 3, 4].map((step) => customerOrderStatus(state({ progressStep: step as 0 })))).toEqual([
      { kind: "Placed", tone: "muted" },
      { kind: "Confirmed", tone: "accent" },
      { kind: "Preparing", tone: "accent" },
      { kind: "Shipped", tone: "accent" },
      { kind: "Delivered", tone: "success" },
    ]);
  });
});

describe("orderProgressStepStates (the one tracker rule both brands draw)", () => {
  it("marks the step the order is at as current, not done, and the next one as upcoming", () => {
    // An order at Preparing: Preparing is in progress, Shipped has not started.
    expect(orderProgressStepStates(2)).toEqual([
      { step: "Placed", state: "done" },
      { step: "Confirmed", state: "done" },
      { step: "Preparing", state: "current" },
      { step: "Shipped", state: "upcoming" },
      { step: "Delivered", state: "upcoming" },
    ]);
  });

  it("starts at Placed and ends at Delivered", () => {
    expect(orderProgressStepStates(0).map((s) => s.state)).toEqual(["current", "upcoming", "upcoming", "upcoming", "upcoming"]);
    expect(orderProgressStepStates(4).map((s) => s.state)).toEqual(["done", "done", "done", "done", "current"]);
  });

  it("has no current step once the order left the delivery path", () => {
    expect(orderProgressStepStates(-1).every((s) => s.state === "upcoming")).toBe(true);
  });
});

describe("stoppedOrderKind", () => {
  it("reads an unexplained stop as OTHER", () => {
    expect(stoppedOrderKind({ stopped: "REFUNDED" })).toBe("REFUNDED");
    expect(stoppedOrderKind({ stopped: null })).toBe("OTHER");
    expect(stoppedOrderMessage({ stopped: null }, t)).toBe("orders.stopped.other");
  });
});

describe("a parcel waiting at its pickup point", () => {
  it("says it is ready to collect beside Shipped, never that it is on its way", () => {
    const waiting = state({ progressStep: 3, active: true, note: "READY_TO_COLLECT" });
    expect(customerOrderStatusDisplay(waiting, t)).toMatchObject({
      label: "orders.step.shipped",
      headline: "orders.headline.readyToCollect",
    });
    expect(customerOrderNote(waiting, t)).toEqual({ label: "orders.note.READY_TO_COLLECT", tone: "success" });
  });
});

describe("customerOrderNote (what else is going on beside the status)", () => {
  it("says nothing on a plain order", () => {
    expect(customerOrderNote(state({ progressStep: 4 }), t)).toBeNull();
  });

  it("names an open return and a refund, in the tone of a thing still going on or done", () => {
    expect(customerOrderNote(state({ progressStep: 4, note: "RETURN_IN_PROGRESS" }), t)).toEqual({
      label: "orders.note.RETURN_IN_PROGRESS",
      tone: "warning",
    });
    expect(customerOrderNote(state({ progressStep: 4, note: "PARTLY_REFUNDED" }), t)).toEqual({
      label: "orders.note.PARTLY_REFUNDED",
      tone: "muted",
    });
  });
});
