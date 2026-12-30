import { describe, expect, it } from "vitest";
import ar from "@/messages/ar.json";
import { createTranslator } from "@/lib/i18n/messages";
import type { PromotionApplied, PromotionSnapshotV1 } from "../types/promotions";
import { goodsCodes, appliedOfferRows, jointMaximumNote, listedCouponSaving, listedDeliveryOfferSaving, listedOfferSaving } from "./appliedOffers";

const applied = (over: Partial<PromotionApplied>): PromotionApplied => ({
  kind: "AUTOMATIC",
  code: null,
  label: "Offer",
  discountType: "PERCENTAGE",
  discountValue: "10",
  level: "ORDER",
  amount: "0",
  ...over,
});

const snapshot = (items: PromotionApplied[]): PromotionSnapshotV1 =>
  ({
    v: 1,
    computedAt: null,
    context: { currencyCode: "AED" },
    applied: items,
    lineAllocations: [],
    totals: { discountTotal: "0" },
    rejected: [],
  }) as unknown as PromotionSnapshotV1;

describe("appliedOfferRows", () => {
  it("lists a gift with purchase as a free gift, and leaves it out only on request (gap 80)", () => {
    const gift = applied({
      label: "Free EDGE with 2 or more items",
      code: "GWP_EDGE",
      type: "GIFT_WITH_PURCHASE",
      amount: "95.00",
    } as Partial<PromotionApplied>);
    expect(appliedOfferRows(snapshot([gift]))).toEqual([
      expect.objectContaining({ label: "Free EDGE with 2 or more items", kind: "status", status: "Free gift" }),
    ]);
    expect(appliedOfferRows(snapshot([gift]), { hideGifts: true })).toEqual([]);
  });

  it("lists savings with the chosen tier's percent, and leaves out coupons", () => {
    const rows = appliedOfferRows(
      snapshot([
        applied({ label: "Spend more, save more", amount: "24.00", metadata: { selectedTier: { percentage: "15.00" } } }),
        applied({ kind: "COUPON", code: "WELCOME", amount: "10" }),
      ]),
    );
    expect(rows).toEqual([
      expect.objectContaining({ label: "Spend more, save more", kind: "saving", amount: 24, tierPercent: "15" }),
    ]);
  });

  it("shows a fixed-amount buy-X-get-Y and part of delivery as 'applied' amounts", () => {
    const rows = appliedOfferRows(
      snapshot([
        applied({ discountType: "BUY_X_GET_Y", amount: "40", metadata: { rewardType: "FIXED_AMOUNT" } }),
        applied({ level: "SHIPPING", discountType: "FIXED_AMOUNT", amount: "5" }),
      ]),
    );
    expect(rows.map((r) => r.kind)).toEqual(["applied", "applied"]);
  });

  it("drops free gifts at checkout (they are order lines there)", () => {
    const items = [applied({ discountType: "GIFT_WITH_PURCHASE", label: "Free mini" })];
    expect(appliedOfferRows(snapshot(items))).toHaveLength(1);
    expect(appliedOfferRows(snapshot(items), { hideGifts: true })).toHaveLength(0);
  });

  it("words free delivery and fallback labels in the page's language", () => {
    const t = createTranslator("ar", ar as unknown as Parameters<typeof createTranslator>[1]);
    const [row] = appliedOfferRows(
      snapshot([applied({ kind: "FREE_SHIPPING", discountType: "FREE_SHIPPING", label: null, amount: "0" })]),
      { t },
    );
    expect(row).toMatchObject({ kind: "status", label: "توصيل مجاني", status: "توصيل مجاني" });
    // English stays the default (server code and older callers).
    expect(appliedOfferRows(snapshot([applied({ label: null, amount: "0" })]))[0]).toMatchObject({ label: "Offer", status: "Applied" });
  });
});

describe("listedOfferSaving (D109)", () => {
  it("counts the goods offers only: a free-delivery offer's saving is the delivery discount", () => {
    const data = snapshot([
      applied({ label: "10% off", amount: "36.00" }),
      applied({ label: "Free delivery from 250", level: "SHIPPING", discountType: "FREE_SHIPPING", amount: "15.00" }),
    ]);
    // The bag's goods discount is 36: the listed offers cover it, so no second "Discount" row.
    expect(listedOfferSaving(data)).toBe(36);
    // …and the delivery offer's saving is the delivery discount it lists (D137).
    expect(listedDeliveryOfferSaving(data)).toBe(15);
  });
});


describe("each saving once in the summary", () => {
  it("counts the code's own line, on the goods or on delivery", () => {
    const code = applied({ kind: "COUPON", code: "WELCOME10", amount: "10.00" });
    const data = snapshot([applied({ code: "AUTO", amount: "20.00" }), code]);
    // Offer row 20 + code line 10 = the bag's discount of 30: no third "Discount" row.
    expect(listedOfferSaving(data) + listedCouponSaving(data)).toBe(30);
    expect(listedCouponSaving(data, "delivery")).toBe(0);
    const delivery = snapshot([{ ...code, level: "SHIPPING", discountType: "FREE_SHIPPING", amount: "15.00" }]);
    expect(listedCouponSaving(delivery)).toBe(0);
    expect(listedCouponSaving(delivery, "delivery")).toBe(15);
  });
});

describe("one delivery fee, several offers that give free delivery", () => {
  const free = { kind: "FREE_SHIPPING", level: "SHIPPING", discountType: "FREE_SHIPPING" } as const;
  const bag = (...items: PromotionApplied[]) => {
    const data = snapshot(items);
    return { ...data, totals: { ...data.totals, shippingDiscount: "15.00" } };
  };
  const shown = (data: PromotionSnapshotV1) => appliedOfferRows(data).map((row) => [row.code, row.kind, row.amount]);

  it("takes the fee off once: the first shows it, the others say what they give", () => {
    const data = bag(applied({ ...free, code: "LADDER-1" }), applied({ ...free, code: "LADDER-2" }));
    expect(shown(data)).toEqual([["LADDER-1", "saving", 15], ["LADDER-2", "status", 0]]);
    expect(appliedOfferRows(data)[1].status).toBe("Free shipping");
    expect(listedDeliveryOfferSaving(data)).toBe(15);
  });

  it("does not repeat an amount another offer already names", () => {
    const data = bag(applied({ ...free, code: "OFFER", amount: "15.00" }), applied({ ...free, code: "LADDER" }));
    expect(shown(data)).toEqual([["OFFER", "saving", 15], ["LADDER", "status", 0]]);
  });
});

describe("jointMaximumNote", () => {
  it("is on the offer the joint maximum made smaller, and on no other", () => {
    const data = {
      ...snapshot([applied({ code: "CUT", amount: "36.00" }), applied({ code: "FULL", amount: "24.00" })]),
      rejected: [
        { code: "cut", reason: "COMBINED_DISCOUNT_CAP", message: "The combined discount limit reduced this offer." },
        { code: "FULL", reason: "PROMOTION_CONFLICT", message: "Other" },
      ],
    } as PromotionSnapshotV1;
    expect(appliedOfferRows(data).map((row) => row.note)).toEqual(["The combined discount limit reduced this offer.", null]);
    expect(jointMaximumNote(data, null)).toBeNull();
  });
});

describe("the codes behind the Discount row", () => {
  it("names the codes that took something off the goods, never the free-delivery code", () => {
    const row = (code: string, level: string, discountType = "PERCENTAGE") => ({ kind: "COUPON", code, label: code, level, discountType, amount: "5.00" });
    const both = { applied: [row("SAVE10", "ORDER"), row("SHIP", "SHIPPING", "FREE_SHIPPING"), row("SAVE5", "ORDER")], rejected: [] };
    expect(goodsCodes(both as never)).toBe("SAVE10, SAVE5");
    expect(goodsCodes({ applied: [row("SHIP", "SHIPPING", "FREE_SHIPPING")], rejected: [] } as never)).toBeNull();
  });
});
