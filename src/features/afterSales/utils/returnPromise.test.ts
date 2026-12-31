import { describe, expect, it } from "vitest";
import { merchantReturnPolicy } from "@/features/catalog/components/CatalogJsonLd";
import { returnPromiseLine } from "@/features/catalog/utils/pdpShipping";
import { deliveryPerks } from "@/brands/sapil/components/product-page/deliveryPerks";
import { returnPromise } from "./returnPromise";

/** The audit's proof (D128): the SA page said 30 days, the admin policy (and JSON-LD) 14. */
const policy = (over: Partial<Parameters<typeof returnPromise>[0] & object> = {}) => ({
  returnsEnabled: true,
  returnWindowDays: 14,
  currencyCode: "AED",
  items: [{ key: "RETURN_SHIPPING_FEE", variant: "FREE", values: {} }],
  ...over,
});
const t = (key: string, params?: Record<string, unknown>) => `${key}:${String(params?.days)}`;

describe("returnPromise: one return promise from the market's policy, both brands (D128/D133)", () => {
  it("reads the window and whether returning is free", () => {
    expect(returnPromise(policy())).toEqual({ days: 14, free: true });
    expect(returnPromise(policy({ items: [{ key: "RETURN_SHIPPING_FEE", variant: "CUSTOMER_PAYS", values: { amount: 15 } }] }))).toEqual({
      days: 14,
      free: false,
    });
  });

  it("promises nothing when returns are off, the window is unknown, or there is no policy", () => {
    expect(returnPromise(policy({ returnsEnabled: false }))).toBeNull();
    expect(returnPromise(policy({ returnWindowDays: 0 }))).toBeNull();
    expect(returnPromise(null)).toBeNull();
  });

  it("a product the market takes no returns of: the page, Sapil's notes and the structured data all say so", () => {
    const promise = returnPromise(policy(), true);
    expect(returnPromiseLine(promise, t as never)).toMatch(/^pdp\.returns\.notReturnable/);
    expect(deliveryPerks(null, null, promise)).toEqual([{ kind: "noReturns" }]);
    const structured = merchantReturnPolicy(policy() as unknown as Parameters<typeof merchantReturnPolicy>[0], "AE", true);
    expect(structured).toMatchObject({ returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted" });
    expect(structured).not.toHaveProperty("merchantReturnDays");
  });

  it("the page line and the structured data say the same number of days", () => {
    const facts = returnPromise(policy());
    expect(returnPromiseLine(facts, t as never)).toBe("pdp.returns.free:14");
    expect(merchantReturnPolicy(policy() as unknown as Parameters<typeof merchantReturnPolicy>[0], "AE")).toMatchObject({ merchantReturnDays: 14 });
  });

  it("Sapil's delivery notes carry the same promise", () => {
    expect(deliveryPerks(null, null, returnPromise(policy()))).toEqual([{ kind: "returns", days: 14, free: true }]);
    expect(deliveryPerks(null, null, null)).toEqual([]);
  });
});
