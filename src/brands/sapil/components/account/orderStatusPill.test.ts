import { describe, expect, it } from "vitest";
import type { CustomerOrderState } from "@/features/orders/utils/orderStatus";
import type { SapilTranslator } from "../../i18n/SapilCopy";
import { orderStatusPill } from "./AccountChrome";
import { orderHeroTone } from "../orders/SapilOrderView";

// The key itself stands in for the words: the test checks which wording each state picks.
const t = ((key: string) => key) as unknown as SapilTranslator;

const state = (over: Partial<CustomerOrderState>): CustomerOrderState => ({
  progressStep: null,
  stopped: null,
  active: false,
  payable: false,
  primaryAction: "VIEW",
  note: null,
  ...over,
});

describe("orderStatusPill (order state split: Sapil shows the server's customer state)", () => {
  it("asks for payment while it is owed", () => {
    expect(orderStatusPill(t, state({ progressStep: 0, payable: true }))).toEqual({
      label: "account.statusPAYMENT_PENDING",
      tone: "warning",
    });
  });

  it("names the tracker step", () => {
    expect([0, 1, 2, 3, 4].map((step) => orderStatusPill(t, state({ progressStep: step as 0 })).label)).toEqual([
      "account.stepPlaced",
      "account.stepConfirmed",
      "account.stepPreparing",
      "account.stepShipped",
      "account.stepDelivered",
    ]);
    expect(orderStatusPill(t, state({ progressStep: 4 })).tone).toBe("success");
  });

  it("says why an order left the delivery path", () => {
    expect(orderStatusPill(t, state({ stopped: "REFUND_PENDING" }))).toEqual({
      label: "account.statusREFUND_PENDING",
      tone: "warning",
    });
    expect(orderStatusPill(t, state({ stopped: "CANCELLED" })).tone).toBe("danger");
    expect(orderStatusPill(t, state({ stopped: "OTHER" })).label).toBe("account.statusNOT_DELIVERED");
    expect(orderStatusPill(t, state({})).label).toBe("account.statusNOT_DELIVERED");
  });

  it("gives the order hero the look of the shared tone", () => {
    expect(orderHeroTone(orderStatusPill(t, state({ progressStep: 2, payable: true })).tone)).toBe("pending");
    expect(orderHeroTone(orderStatusPill(t, state({ progressStep: 2 })).tone)).toBe("info");
    expect(orderHeroTone(orderStatusPill(t, state({ progressStep: 4 })).tone)).toBe("ok");
    expect(orderHeroTone(orderStatusPill(t, state({ stopped: "CANCELLED" })).tone)).toBe("failed");
    expect(orderHeroTone(orderStatusPill(t, state({ stopped: "REFUND_PENDING" })).tone)).toBe("pending");
  });
});
