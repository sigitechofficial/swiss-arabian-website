import { describe, expect, it } from "vitest";
import type { PromotionSnapshotV1 } from "@/features/promotions/types/promotions";
import { bundleOfferCodes } from "./bagData";
import { withoutOffers } from "./SapilOfferTags";

const snapshot = {
  applied: [
    { code: "BUNDLE_ZEYN", metadata: { setBundle: { lines: [{ ref: "line-1", sku: "Z1" }] } } },
    { code: "LADDER", metadata: null },
  ],
  lineAllocations: [
    {
      ref: "line-1",
      sku: "Z1",
      amount: "20.75",
      parts: [
        { code: "BUNDLE_ZEYN", label: "Any 3 Zeyn 15% off", amount: "15.75" },
        { code: "LADDER", label: "Spend more", amount: "5" },
      ],
    },
  ],
} as unknown as PromotionSnapshotV1;

describe("one tag per offer per line (QA-132)", () => {
  it("finds the bundle offers a line is part of", () => {
    expect(bundleOfferCodes(snapshot, { cartItemId: "line-1" })).toEqual(["BUNDLE_ZEYN"]);
    expect(bundleOfferCodes(snapshot, { cartItemId: "other" })).toEqual([]);
    expect(bundleOfferCodes(null, { cartItemId: "line-1" })).toEqual([]);
  });

  it("leaves the bundle's part out of the line's offer tags; the other offers stay", () => {
    const parts = withoutOffers(snapshot, ["BUNDLE_ZEYN"])?.lineAllocations[0]?.parts ?? [];
    expect(parts.map((part) => part.code)).toEqual(["LADDER"]);
    expect(withoutOffers(snapshot, [])).toBe(snapshot);
  });
});
