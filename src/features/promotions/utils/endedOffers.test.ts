import { describe, expect, it } from "vitest";
import type { PromotionApplied, PromotionSnapshotV1 } from "../types/promotions";
import { bagKey, endedOffers, quotedOffers } from "./endedOffers";

const offer = (code: string, kind = "AUTOMATIC", amount = "20.00") =>
  ({ kind, code, label: code, discountType: "PERCENTAGE", discountValue: "10", level: "ORDER", amount }) as PromotionApplied;
const answer = (applied: PromotionApplied[], rejected: PromotionSnapshotV1["rejected"] = []) =>
  ({
    applied,
    rejected,
    totals: { discountTotal: String(applied.reduce((sum, item) => sum + Number(item.amount), 0)) },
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
