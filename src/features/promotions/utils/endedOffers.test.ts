import { describe, expect, it } from "vitest";
import type { PromotionApplied, PromotionSnapshotV1 } from "../types/promotions";
import { bagKey, endedOffers, quotedOffers } from "./endedOffers";

const offer = (code: string, kind = "AUTOMATIC", amount = "20.00") =>
  ({ kind, code, label: code, discountType: "PERCENTAGE", discountValue: "10", level: "ORDER", amount }) as PromotionApplied;
const answer = (applied: PromotionApplied[], rejected: PromotionSnapshotV1["rejected"] = [], totals = {}) =>
  ({
    applied,
    rejected,
    totals: { amountPayable: String(200 - applied.reduce((sum, item) => sum + Number(item.amount), 0)), ...totals },
  }) as unknown as PromotionSnapshotV1;
const bag = bagKey([{ variantId: "a", quantity: 1 }], "AED");
const ended = (before: PromotionSnapshotV1, after: PromotionSnapshotV1, bagAfter = bag) =>
  endedOffers(quotedOffers(bag, before), quotedOffers(bagAfter, after), after).map((item) => item.code);

describe("endedOffers: why the same bag costs more", () => {
  it("names an offer the shop paused", () => {
    expect(ended(answer([offer("SUMMER"), offer("KEPT")]), answer([offer("KEPT")]))).toEqual(["SUMMER"]);
  });
  it("says nothing when the shopper changed the bag", () => {
    const smaller = bagKey([{ variantId: "a", quantity: 2 }], "AED");
    expect(ended(answer([offer("SUMMER")]), answer([]), smaller)).toEqual([]);
  });
  it("says nothing when another offer saves at least as much", () => {
    expect(ended(answer([offer("SUMMER")]), answer([offer("BETTER", "AUTOMATIC", "30.00")]))).toEqual([]);
  });
  it("says nothing when the bag costs the same: its free delivery now comes from the shop", () => {
    const before = answer([offer("LADDER")], [], { amountPayable: "180", shippingDiscount: "15" });
    expect(ended(before, answer([], [], { amountPayable: "180" }))).toEqual([]);
  });
  it("counts in the bag's own currency: a few fils more are a higher price in Kuwait", () => {
    const kuwait = { context: { currencyCode: "KWD" } };
    const before = { ...answer([offer("SUMMER", "AUTOMATIC", "0.004")], [], { amountPayable: "9.996" }), ...kuwait };
    const after = (amountPayable: string) => ({ ...answer([], [], { amountPayable }), ...kuwait }) as PromotionSnapshotV1;
    expect(ended(before as PromotionSnapshotV1, after("10.000"))).toEqual(["SUMMER"]);
    expect(ended(before as PromotionSnapshotV1, after("9.996"))).toEqual([]);
  });
  it("does not take a payment with points for a lower price", () => {
    const before = answer([offer("SUMMER")], [], { amountPayable: "180" });
    expect(ended(before, answer([], [], { amountPayable: "150", loyaltyApplied: "50" }))).toEqual(["SUMMER"]);
  });
  it("tells a code the shop stopped from one the shopper took off", () => {
    const before = answer([offer("WELCOME", "COUPON")]);
    expect(ended(before, answer([], [{ code: "welcome", reason: "COUPON_INACTIVE" }]))).toEqual(["WELCOME"]);
    expect(ended(before, answer([]))).toEqual([]);
  });
  it("is the same bag whatever the order of its lines", () => {
    const lines = [{ variantId: "a", quantity: 1 }, { variantId: "b", quantity: 2 }];
    expect(bagKey(lines, "AED")).toBe(bagKey([...lines].reverse(), "AED"));
  });
});
