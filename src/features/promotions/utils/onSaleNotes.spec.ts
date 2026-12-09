import { describe, expect, it } from "vitest";
import { createTranslator } from "@/lib/i18n/messages";
import en from "@/messages/en.json";
import { readPromotionSnapshot, type PromotionOffer, type PromotionSnapshotV1 } from "../types/promotions";
import { onSaleNotes } from "./onSaleNotes";

const t = createTranslator("en", en);

describe("on-sale note in the bag (contract C9)", () => {
  it("says nothing without the fact", () => {
    expect(onSaleNotes({ snapshot: (readPromotionSnapshot({}) as PromotionSnapshotV1), offers: [{ code: "PD15", title: "15% off" }] }, t)).toEqual([]);
    expect(onSaleNotes({}, t)).toEqual([]);
  });

  it("names the offer once, from an offer row, its rejected row or an applied row's metadata", () => {
    const offers = [
      { code: "PD15", title: "Buy 3 Get 15% Off", excludedOnSaleLines: 2 },
      { campaignCode: "WINTER", title: "Winter 10%", rejected: { reason: "MIN_ELIGIBLE_QUANTITY", excludedOnSaleLines: 1 } },
    ] as unknown as PromotionOffer[];
    const snapshot = {
      ...(readPromotionSnapshot({}) as PromotionSnapshotV1),
      applied: [{ kind: "PRODUCT_DISCOUNT", code: "PD15", label: "PD15", amount: "10", metadata: { excludedOnSaleLines: 2 } }],
      rejected: [{ code: "SAVE10", excludedOnSaleLines: "1" }],
    } as unknown as PromotionSnapshotV1;
    expect(onSaleNotes({ snapshot, offers }, t)).toEqual([
      "Items already on sale don’t count for Buy 3 Get 15% Off.",
      "Items already on sale don’t count for Winter 10%.",
      "Items already on sale don’t count for SAVE10.",
    ]);
  });

  it("ignores zero or bad counts", () => {
    const offers = [{ code: "PD15", title: "15%", excludedOnSaleLines: 0 }, { code: "X", title: "X", excludedOnSaleLines: "n/a" }];
    expect(onSaleNotes({ offers: offers as unknown as PromotionOffer[] }, t)).toEqual([]);
  });
});
