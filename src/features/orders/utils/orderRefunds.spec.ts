import { describe, expect, it } from "vitest";
import { createTranslator } from "@/lib/i18n/messages";
import ar from "@/messages/ar.json";
import {
  readCustomerRefunds,
  refundHeadlineAmount,
  refundPartText,
  refundStateDisplay,
  toOrderRefundView,
} from "./orderRefunds";
import { aed } from "@/test/money";

const split = {
  refundId: "rf-1",
  refundNumber: "RFND-1",
  state: "completed",
  requestedAmount: "196.00",
  refundedAmount: "196.00",
  currency: "AED",
  requestedAt: "2026-11-18T08:00:00.000Z",
  completedAt: "2026-11-19T10:00:00.000Z",
  parts: [
    { type: "card", label: "Card ending 4242", amount: "96.00", currency: "AED", points: null, cardLast4: "4242", giftCardMaskedCode: null, state: "done" },
    { type: "gift_card", label: "Gift card ••••N5D5", amount: "100.00", currency: "AED", points: null, cardLast4: null, giftCardMaskedCode: "••••N5D5", state: "done" },
    { type: "points", label: "500 reward points", amount: "5.00", currency: "AED", points: "500", cardLast4: null, paidWith: null, giftCardMaskedCode: null, state: "pending" },
  ],
};

describe("order refunds", () => {
  it("reads the refunded items by name, and none for an older payload or an amount", () => {
    const [named, amount] = readCustomerRefunds([
      { ...split, items: [{ orderLineId: "l1", name: "Oud 50 ml", quantity: 2 }, { quantity: 1 }] },
      split,
    ]);
    expect(named.items).toEqual([{ name: "Oud 50 ml", quantity: 2 }]);
    expect(amount.items).toEqual([]);
  });

  it("reads a split refund and words each part for the customer", () => {
    const [refund] = readCustomerRefunds([split]);
    expect(refund.state).toBe("completed");
    expect(refundHeadlineAmount(refund)).toBe("196.00");
    expect(refund.parts.map((part) => refundPartText(part, "AED"))).toEqual([
      `${aed("96.00")} to your card ending 4242`,
      `${aed("100.00")} to gift card ••••N5D5`,
      "500 points",
    ]);
    expect(refund.parts.map((part) => part.state)).toEqual(["done", "done", "pending"]);
  });

  it("falls back to provider-neutral wording", () => {
    const [refund] = readCustomerRefunds([
      {
        ...split,
        state: "processing",
        parts: [
          { type: "card", amount: "40.00", currency: "AED", cardLast4: null, state: "pending" },
          { type: "cash_on_delivery", amount: "20.00", currency: "AED", state: "pending" },
          { type: "gift_card", amount: "5.00", currency: "AED", giftCardMaskedCode: null, state: "pending" },
          { type: "unknown_tender", amount: "1.00" },
        ],
      },
    ]);
    expect(refund.parts.map((part) => refundPartText(part, "AED"))).toEqual([
      `${aed("40.00")} to your original payment method`,
      `${aed("20.00")} by bank transfer or cash`,
      `${aed("5.00")} to your gift card`,
    ]);
  });

  it("maps every customer state to a label, note and tone", () => {
    expect(refundStateDisplay("processing")).toMatchObject({ label: "Processing", tone: "accent" });
    expect(refundStateDisplay("waiting_for_review")).toMatchObject({ label: "Waiting for review", tone: "warning" });
    expect(refundStateDisplay("completed")).toMatchObject({ label: "Sent", tone: "success" });
    expect(refundStateDisplay("manual_payout")).toMatchObject({ label: "Being sent by our team", tone: "accent" });
    expect(refundStateDisplay("manual_payout").note).toMatch(/our team will send this refund/i);
    expect(refundStateDisplay("manual_payout", undefined, [{ type: "cash_on_delivery" }]).note).toMatch(
      /contact you to arrange this refund by bank transfer or cash/i,
    );
    expect(refundStateDisplay("not_approved")).toMatchObject({ label: "Not approved", tone: "danger" });
    expect(refundStateDisplay("cancelled")).toMatchObject({ label: "Cancelled", tone: "muted" });
  });

  it("BUG-008: a completed refund only mentions card timing when part of it goes back to a card", () => {
    const card = refundStateDisplay("completed", undefined, [{ type: "card" }, { type: "gift_card" }], "5–12 working days").note;
    expect(card).toMatch(/card refunds can take 5–12 working days/i);
    // No refund time known (an older backend): none is said.
    expect(refundStateDisplay("completed", undefined, [{ type: "card" }]).note).toBe("We've sent this refund.");

    const cod = refundStateDisplay("completed", undefined, [{ type: "cash_on_delivery" }]).note;
    expect(cod).toBe("We've sent this refund by bank transfer or cash, as arranged with our team.");
    expect(cod).not.toMatch(/card/i);

    for (const parts of [[], [{ type: "gift_card" as const }], [{ type: "points" as const }]]) {
      expect(refundStateDisplay("completed", undefined, parts).note).toBe("We've sent this refund.");
    }
  });

  it("BUG-008: the cash on delivery refund note reads in Arabic without the card wording", () => {
    const t = createTranslator("ar", ar as never);
    const note = refundStateDisplay("completed", t, [{ type: "cash_on_delivery" }]).note;
    expect(note).toContain("بتحويل بنكي أو نقدًا");
    expect(note).not.toContain("البطاقة");
  });

  it("ST-22: a bank transfer paid back by hand never mentions a card", () => {
    const parts = [{ ...split.parts[0], type: "bank_transfer", label: "Bank transfer", cardLast4: null }];
    const [refund] = readCustomerRefunds([{ ...split, parts }]);
    expect(refund.parts[0].type).toBe("bank_transfer");
    expect(refundStateDisplay("completed", undefined, refund.parts).note).not.toMatch(/card/i);
    expect(refundPartText(refund.parts[0], "AED")).toMatch(/bank transfer/i);
  });

  it("words parts in Arabic", () => {
    const t = createTranslator("ar", ar as never);
    const [refund] = readCustomerRefunds([split]);
    // The amount keeps its own order inside the Arabic sentence (bidi isolate, UAE-G922).
    expect(refundPartText(refund.parts[0], "AED", t)).toBe(`\u2068${aed("96.00")}\u2069 إلى بطاقتك المنتهية بـ 4242`);
    expect(refundStateDisplay("waiting_for_review", t).label).toBe("بانتظار المراجعة");
  });

  it("reads the order's own refund time; none from an older backend", () => {
    expect(readCustomerRefunds([{ ...split, refundDays: { min: 5, max: 12 } }])[0].refundDays).toEqual({ min: 5, max: 12 });
    expect(readCustomerRefunds([split])[0].refundDays).toBeNull();
  });

  it("reads older payloads (status + amount) and ignores junk", () => {
    expect(readCustomerRefunds([{ refundId: "rf-9", amount: "25.00", status: "MANUAL_REVIEW" }])).toEqual([
      expect.objectContaining({ refundId: "rf-9", requestedAmount: "25.00", state: "waiting_for_review", parts: [] }),
    ]);
    expect(readCustomerRefunds([{ status: "REJECTED", amount: "1" }])[0].state).toBe("not_approved");
    expect(readCustomerRefunds(undefined)).toEqual([]);
    expect(readCustomerRefunds([null, "x"])).toEqual([]);
  });

  it("keeps the older one-line shape for views that still read it", () => {
    const [refund] = readCustomerRefunds([split]);
    expect(toOrderRefundView(refund)).toMatchObject({
      refundId: "RFND-1",
      amount: "196.00",
      currency: "AED",
      status: "COMPLETED",
      requiresManualReview: false,
    });
  });
});

describe("refund points label", () => {
  it("groups thousands", () => {
    expect(
      refundPartText(
        { type: "points", amount: "10.00", currency: "AED", points: "1000.0000", cardLast4: null, paidWith: null, giftCardMaskedCode: null, state: "done" },
        "AED",
      ),
    ).toBe("1,000 points");
  });
});

describe("exchange credit refund part", () => {
  it("names the original order's payment", () => {
    expect(
      refundPartText(
        { type: "original_order", amount: "80.00", currency: "AED", points: null, cardLast4: null, paidWith: null, giftCardMaskedCode: null, state: "pending" },
        "AED",
      ),
    ).toMatch(/to how you paid for your original order$/);
  });
});

describe("store credit refund part", () => {
  it("says it went to store credit, not to the card", () => {
    const [refund] = readCustomerRefunds([{
      refundId: "rf-2",
      state: "completed",
      requestedAmount: "80.00",
      currency: "AED",
      parts: [{ type: "store_credit", amount: "80.00", currency: "AED", state: "completed" }],
    }]);
    expect(refundPartText(refund.parts[0], "AED")).toMatch(/to your store credit$/);
  });
});

describe("D201: refund lines say how the payment was made", () => {
  it("names the wallet and card the payment recorded, never the gateway", () => {
    const [refund] = readCustomerRefunds([{
      refundId: "rf-1",
      state: "completed",
      requestedAmount: "96.00",
      currency: "AED",
      parts: [
        {
          type: "card",
          amount: "96.00",
          currency: "AED",
          cardLast4: "4242",
          paidWith: "Apple Pay · Visa •••• 4242",
          state: "done",
        },
      ],
    }]);
    const text = refundPartText(refund.parts[0], "AED");
    expect(text).toContain("Apple Pay · Visa •••• 4242");
    expect(text).not.toMatch(/stripe|paymob|telr/i);
  });
});
