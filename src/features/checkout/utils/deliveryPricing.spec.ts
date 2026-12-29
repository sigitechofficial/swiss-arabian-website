import { describe, expect, it } from "vitest";
import type { CheckoutSessionResponse, DeliveryMethodOption } from "../types/checkout";
import { deliveryPricingKey, withSelectedDeliveryFee } from "./deliveryPricing";

const method = (id: string, fee: string | null): DeliveryMethodOption => ({
  zoneDeliveryMethodId: `zdm-${id}`,
  deliveryMethodId: `dm-${id}`,
  partnerCode: "iq",
  methodCode: id,
  displayName: id,
  isDefault: id === "standard",
  estimatedFee: fee,
});

describe("BUG-009 delivery pricing", () => {
  it("the chosen method takes the session's fee; the others keep the list's", () => {
    const list = [method("standard", "16.00"), method("express", "30.00")];
    const next = withSelectedDeliveryFee(list, {
      deliveryMethodId: "dm-standard",
      zoneDeliveryMethodId: "zdm-standard",
      partnerCode: "iq",
      methodCode: "standard",
      estimatedFee: "0.00",
    });
    expect(next.map((m) => m.estimatedFee)).toEqual(["0.00", "30.00"]);
  });

  it("leaves the list alone without a priced choice", () => {
    const list = [method("standard", "16.00")];
    expect(withSelectedDeliveryFee(list, null)).toBe(list);
    expect(
      withSelectedDeliveryFee(list, {
        deliveryMethodId: "dm-standard",
        zoneDeliveryMethodId: "zdm-standard",
        partnerCode: null,
        methodCode: null,
        estimatedFee: null,
      }),
    ).toBe(list);
  });

  it("the pricing key moves with subtotal, discount and delivery discount, not with the shipping total", () => {
    const base = {
      totalsEstimate: { subtotal: "100.00", discount: "0.00", shipping: "16.00", tax: "0.00", total: "116.00" },
      promotionSnapshot: { totals: { shippingDiscount: "0.00" } },
    } as unknown as CheckoutSessionResponse;
    const key = deliveryPricingKey(base);
    expect(deliveryPricingKey({ ...base, totalsEstimate: { ...base.totalsEstimate!, shipping: "0.00" } })).toBe(key);
    expect(deliveryPricingKey({ ...base, totalsEstimate: { ...base.totalsEstimate!, subtotal: "200.00" } })).not.toBe(key);
    expect(deliveryPricingKey({ ...base, totalsEstimate: { ...base.totalsEstimate!, discount: "20.00" } })).not.toBe(key);
    expect(deliveryPricingKey(null)).toBeNull();
  });

  it("the pricing key moves when other items come in at the same subtotal: they can weigh more", () => {
    const holding = (variantId: string) =>
      ({
        items: [{ variantId, quantity: "1" }],
        totalsEstimate: { subtotal: "100.00", discount: "0.00" },
      }) as unknown as CheckoutSessionResponse;
    expect(deliveryPricingKey(holding("heavy"))).not.toBe(deliveryPricingKey(holding("light")));
    expect(deliveryPricingKey(holding("light"))).toBe(deliveryPricingKey(holding("light")));
  });
});
