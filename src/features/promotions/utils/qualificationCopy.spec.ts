import { describe, expect, it } from "vitest";
import { shippingDiscountAmount, visibleApplied, type PromotionSnapshotV1 } from "../types/promotions";
import { offerQualificationMessage } from "./qualificationCopy";
import { aed } from "@/test/money";

const currency = "AED";

describe("qualification copy", () => {
  it("renders remainingAmount directly for a minimum order", () => {
    expect(
      offerQualificationMessage(
        {
          discountType: "FREE_SHIPPING",
          qualification: { status: "INELIGIBLE", remainingAmount: "75.00", minOrderAmount: "300.00" },
          rejected: { reason: "MIN_ORDER", minOrderAmount: "300.00" },
        },
        currency,
      ),
    ).toBe(`Spend ${aed("75.00")} to unlock free shipping.`);
  });

  it("names an untitled offer by the server's discountType, never free shipping by default", () => {
    const untitled = {
      qualification: { status: "INELIGIBLE" as const, remainingAmount: "75.00" },
      rejected: { reason: "MIN_ORDER" },
    };
    expect(offerQualificationMessage({ ...untitled, discountType: "PERCENTAGE" }, currency)).toBe(
      `Spend ${aed("75.00")} to unlock this offer.`,
    );
    // Delivery already free: a free-delivery offer has nothing left to unlock; another offer has.
    expect(
      offerQualificationMessage({ ...untitled, discountType: "FREE_SHIPPING" }, currency, { shippingApplied: true }),
    ).toBeNull();
    expect(
      offerQualificationMessage({ ...untitled, discountType: "PERCENTAGE" }, currency, { shippingApplied: true }),
    ).toBe(`Spend ${aed("75.00")} to unlock this offer.`);
  });

  it("uses the offer title with a structured minimum when remaining is absent", () => {
    expect(
      offerQualificationMessage(
        {
          title: "Eid weekend",
          qualification: { status: "INELIGIBLE", minOrderAmount: "300.00" },
          rejected: { reason: "MIN_ORDER" },
        },
        currency,
      ),
    ).toBe(`Spend ${aed("300.00")} to unlock Eid weekend.`);
  });

  it("uses safe copy for an eligible-subtotal miss and can show a server remaining amount", () => {
    expect(
      offerQualificationMessage(
        { rejected: { reason: "MIN_ELIGIBLE_SUBTOTAL", message: "MIN_ELIGIBLE_SUBTOTAL" } },
        currency,
      ),
    ).toBe("Add more eligible items to unlock this offer.");
    expect(
      offerQualificationMessage(
        {
          rejected: {
            reason: "MIN_ELIGIBLE_SUBTOTAL",
            message: "Add another Shaghaf bottle to qualify.",
            remainingAmount: "50.00",
          },
        },
        currency,
      ),
    ).toBe("Add another Shaghaf bottle to qualify.");
    expect(
      offerQualificationMessage(
        {
          qualification: { remainingAmount: "50.00" },
          rejected: { reason: "MIN_ELIGIBLE_SUBTOTAL" },
        },
        currency,
      ),
    ).toBe(`Spend ${aed("50.00")} to unlock this offer.`);
  });

  it("counts the missing items when the server sends them (contract C3)", () => {
    expect(
      offerQualificationMessage(
        {
          rejected: { reason: "MIN_ELIGIBLE_QUANTITY" },
          qualification: { remainingQuantity: 2, benefitLabel: "15% off" },
        },
        "AED",
      ),
    ).toBe("Add 2 more items to get 15% off.");
    expect(
      offerQualificationMessage(
        {
          rejected: { reason: "MIN_ORDER_QUANTITY" },
          qualification: { remainingQuantity: 1, benefitLabel: "a free EDGE" },
        },
        "AED",
      ),
    ).toBe("Add 1 more item to get a free EDGE.");
  });

  it("uses safe copy for quantity and required-product misses", () => {
    expect(offerQualificationMessage({ rejected: { reason: "MIN_ORDER_QUANTITY" } }, "AED")).toBe(
      "Add more items to unlock this offer.",
    );
    expect(offerQualificationMessage({ rejected: { reason: "MIN_ELIGIBLE_QUANTITY" } }, "AED")).toBe(
      "Add more eligible items to unlock this offer.",
    );
    expect(offerQualificationMessage({ rejected: { reason: "REQUIRED_PRODUCT_MISSING" } }, "AED")).toBe(
      "Add the required item to use this offer.",
    );
  });

  it("uses customer-safe copy for Loyalty eligibility misses", () => {
    expect(offerQualificationMessage({ rejected: { reason: "LOYALTY_TIER_REQUIRED" } }, "AED")).toBe(
      "This offer isn’t available with your current Rewards status.",
    );
    expect(offerQualificationMessage({ rejected: { reason: "LOYALTY_TIER_MISMATCH" } }, "AED")).toBe(
      "This offer isn’t available with your current Rewards status.",
    );
    expect(
      offerQualificationMessage({
        rejected: { reason: "LOYALTY_MEMBER_REQUIRED", message: "Join Rewards to use this offer." },
      }, "AED"),
    ).toBe("Join Rewards to use this offer.");
    expect(offerQualificationMessage({ rejected: { reason: "LOYALTY_TIER_REQUIRED" } }, "AED")).not.toMatch(
      /Gold|Silver|requiredTier/,
    );
  });

  it("renders pending method offers as information, not as applied", () => {
    expect(
      offerQualificationMessage({
        selected: true,
        qualification: { status: "PENDING", pendingReason: "PAYMENT_METHOD_REQUIRED" },
      }, "AED"),
    ).toBe("Select an eligible payment method at checkout to use this offer.");
    expect(
      offerQualificationMessage({
        qualification: { status: "PENDING", pendingReason: "SHIPPING_METHOD_REQUIRED" },
      }, "AED"),
    ).toBe("Select an eligible delivery method at checkout to use this offer.");
  });

  it("does not treat a pending free-shipping offer as unlocked", () => {
    const snapshot: PromotionSnapshotV1 = {
      v: 1,
      computedAt: null,
      context: { brandCode: null, zoneCode: "UAE", currencyCode: "AED", salesChannelCode: null },
      applied: [],
      lineAllocations: [],
      totals: { discountTotal: "0", shippingDiscount: "0" },
      rejected: [],
    };
    expect(shippingDiscountAmount(snapshot)).toBe(0);
    expect(visibleApplied(snapshot)).toEqual([]);
    const message = offerQualificationMessage({
      title: "Free shipping",
      qualification: { status: "PENDING", pendingReason: "SHIPPING_METHOD_REQUIRED" },
    }, "AED");
    expect(message).not.toMatch(/unlocked/i);
    expect(message).not.toMatch(/applied/i);
  });
  it("says nothing about spending when the server has nothing left to spend (UAE T7)", () => {
    // The bag is over the threshold but delivery is not priced yet, so the server rejects
    // free delivery with remainingAmount "0.00". "Spend AED 0.00 to unlock …" is wrong.
    expect(
      offerQualificationMessage(
        {
          title: `Free delivery over ${aed("200")}`,
          discountType: "FREE_SHIPPING",
          qualification: {
            status: "INELIGIBLE",
            minOrderAmount: "200.00",
            remainingAmount: "0.00",
            qualifyingSubtotal: "230.00",
          },
          rejected: { reason: "NO_ELIGIBLE_DISCOUNT" },
        },
        currency,
      ),
    ).toBeNull();
    expect(
      offerQualificationMessage(
        {
          qualification: { status: "INELIGIBLE", remainingAmount: "0" },
          rejected: { reason: "MIN_ELIGIBLE_SUBTOTAL" },
        },
        currency,
      ),
    ).toBeNull();
  });
});
