import { describe, expect, it } from "vitest";
import { giftSelectionSignature, type PromotionSnapshotV1 } from "@/features/promotions/types/promotions";
import { promotionCheckoutSignature } from "./promotionCheckoutSignature";

// 2026-12-20 (local SA checkout): a gift chosen on checkout changed no line, discount or tender, so the
// checkout kept its old order lines (no gift line, no "Change gift") until a reload.
const withGifts = (gifts: unknown[]) => ({ gifts }) as unknown as PromotionSnapshotV1;
const sig = (snapshot: PromotionSnapshotV1 | null) =>
  promotionCheckoutSignature({ lines: [], gifts: giftSelectionSignature(snapshot) });

describe("the checkout signature follows the gifts chosen", () => {
  it("changes when a gift still to choose is chosen", () => {
    const awaiting = withGifts([{ promotionCode: "GWP-CHOICE", giftItems: [] }]);
    const chosen = withGifts([{ promotionCode: "GWP-CHOICE", giftItems: [{ sku: "MUS7108001N", quantity: 1 }] }]);
    expect(sig(chosen)).not.toBe(sig(awaiting));
  });

  it("changes when the chosen gift is swapped", () => {
    const a = withGifts([{ promotionCode: "GWP-CHOICE", giftItems: [{ sku: "SBAL140401", quantity: 1 }] }]);
    const b = withGifts([{ promotionCode: "GWP-CHOICE", giftItems: [{ sku: "MUS7108001N", quantity: 1 }] }]);
    expect(sig(a)).not.toBe(sig(b));
  });

  it("does not change when the same gifts come back in another order", () => {
    const a = withGifts([
      { promotionCode: "B", giftItems: [{ sku: "Y", quantity: 1 }, { sku: "X", quantity: 2 }] },
      { promotionCode: "A", giftItems: [] },
    ]);
    const b = withGifts([
      { promotionCode: "A", giftItems: [] },
      { promotionCode: "B", giftItems: [{ sku: "X", quantity: 2 }, { sku: "Y", quantity: 1 }] },
    ]);
    expect(sig(a)).toBe(sig(b));
  });

  it("is empty without gifts", () => {
    expect(giftSelectionSignature(null)).toBe("");
  });
});
