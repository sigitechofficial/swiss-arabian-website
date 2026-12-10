import { describe, expect, it } from "vitest";

import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { getTranslator } from "@/lib/i18n/messages";

import type { PlanProduct } from "../types/subscription.types";
import {
  assertNoBillingCopy,
  buildRegisterBody,
  moveVariant,
  planFeeLabel,
  subscriptionPriceLines,
  registrationFingerprint,
  registrationIdempotencyKey,
  registrationSuccessCopy,
  replaceRegistrationIdempotencyKey,
  retainAudienceSelections,
  audienceChangeNotice,
  searchPlanProducts,
  activeRegistrationConsent,
  selectableProducts,
  selectVariant,
  SubscriptionRuleError,
} from "./subscriptionRules";
import { aed } from "@/test/money";

const products: PlanProduct[] = [
  { variantId: "v-cheap", productId: "p1", sku: "LOW", name: "Low" },
  { variantId: "v-high", productId: "p2", sku: "HIGH", name: "Above the plan fee" },
];

function memoryStore() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe("subscription rules", () => {
  it("shows the fixed monthly fee exactly", () => {
    expect(planFeeLabel("65.00", "AED", "MONTH")).toBe(`${aed("65.00")} / month`);
    expect(planFeeLabel("150.00", "AED", "MONTH")).not.toContain("1449");
  });

  it("shows included shipping from the server monthly total", () => {
    const lines = subscriptionPriceLines({
      amount: "65.00",
      currencyCode: "AED",
      shippingMode: "INCLUDED",
      shippingAmount: "0.00",
      monthlyTotal: "65.00",
    });
    expect(lines).toMatchObject({
      available: true,
      subscription: `Subscription ${aed("65.00")}/month`,
      shipping: "Shipping included",
      total: `Total ${aed("65.00")}/month`,
      totalAmount: "65.00",
    });
  });

  it("shows extra shipping without adding the amounts itself", () => {
    const lines = subscriptionPriceLines({
      amount: "65.00",
      currencyCode: "AED",
      shippingMode: "EXTRA_FIXED",
      shippingAmount: "10.00",
      monthlyTotal: "75.00",
    });
    expect(lines).toMatchObject({
      available: true,
      shipping: `Shipping ${aed("10.00")}/month`,
      total: `Total ${aed("75.00")}/month`,
      totalAmount: "75.00",
    });
  });

  it("accepts and shows three-decimal currencies to the fils", () => {
    const lines = subscriptionPriceLines({
      amount: "10.120",
      currencyCode: "KWD",
      shippingMode: "EXTRA_FIXED",
      shippingAmount: "1.500",
      monthlyTotal: "11.620",
    });
    expect(lines).toMatchObject({
      available: true,
      subscription: "Subscription KWD 10.120/month",
      shipping: "Shipping KWD 1.500/month",
      total: "Total KWD 11.620/month",
      totalAmount: "11.620",
    });
    expect(subscriptionPriceLines({ amount: "65.001", currencyCode: "AED" })).toMatchObject({ available: false });
  });

  it("falls back only when shipping is included and zero", () => {
    expect(
      subscriptionPriceLines({ amount: "65.00", currencyCode: "AED" }).available,
    ).toBe(true);
    expect(
      subscriptionPriceLines({
        amount: "65.00",
        currencyCode: "AED",
        shippingMode: "EXTRA_FIXED",
        shippingAmount: "10.00",
      }),
    ).toMatchObject({ available: false });
  });

  it("does not send prices on a registration body", () => {
    const body = buildRegisterBody({
      zoneCode: "UAE",
      planCode: "MONTHLY_65",
      mode: "QUEUE",
      audience: "MEN",
      variantIds: ["v-cheap"],
      customerAddressId: "addr",
      consentTextVersion: "from-legal",
      consentTextHash: "h".repeat(64),
      allowedVariantIds: ["v-cheap", "v-high"],
      queueLimit: 12,
    });
    expect(body).not.toHaveProperty("amount");
    expect(body).not.toHaveProperty("shippingAmount");
    expect(body).not.toHaveProperty("monthlyTotal");
  });

  it("sends an applied subscription discount code, and a new code is a new request (J9)", () => {
    const input = {
      zoneCode: "UAE",
      planCode: "MONTHLY_65",
      mode: "SURPRISE" as const,
      audience: "MEN" as const,
      variantIds: [],
      customerAddressId: "addr",
      consentTextVersion: "from-legal",
      consentTextHash: "h".repeat(64),
      allowedVariantIds: [],
      queueLimit: 12,
    };
    const without = buildRegisterBody(input);
    const withCode = buildRegisterBody({ ...input, discountCode: " WELCOME20 " });
    expect(without).not.toHaveProperty("discountCode");
    expect(withCode.discountCode).toBe("WELCOME20");
    expect(registrationFingerprint(withCode)).not.toBe(registrationFingerprint(without));
  });

  it("keeps variants above the plan fee", () => {
    const rows = selectableProducts([
      { ...products[0], retailPrice: 40 },
      { ...products[1], retailPrice: 1449.9 },
    ]);
    expect(rows.map((row) => row.variantId)).toEqual(["v-cheap", "v-high"]);
  });

  it("searches only the approved set", () => {
    expect(searchPlanProducts(products, "above").map((row) => row.sku)).toEqual(["HIGH"]);
  });

  it("queue preserves order and ignores a duplicate", () => {
    const allowed = new Set(["a", "b", "c"]);
    let selected = selectVariant("QUEUE", [], "b", allowed, 12);
    selected = selectVariant("QUEUE", selected, "a", allowed, 12);
    selected = selectVariant("QUEUE", selected, "b", allowed, 12);
    expect(selected).toEqual(["b", "a"]);
    expect(moveVariant(selected, 1, -1)).toEqual(["a", "b"]);
  });

  it("rejects a variant that is not approved", () => {
    expect(() => selectVariant("QUEUE", [], "missing", new Set(["a"]), 12)).toThrow(/not on this plan/);
  });

  it("builds a surprise registration without variant ids", () => {
    const body = buildRegisterBody({
      zoneCode: "UAE",
      planCode: "MONTHLY_65",
      mode: "SURPRISE",
      audience: "WOMEN",
      variantIds: [],
      customerAddressId: "addr",
      consentTextVersion: "from-legal",
      consentTextHash: "h".repeat(64),
      allowedVariantIds: ["v-high"],
      queueLimit: 12,
    });
    expect(body.variantIds).toBeUndefined();
    expect("scheduleVersionId" in body).toBe(false);
    expect(body.mode).toBe("SURPRISE");
    expect(body.audience).toBe("WOMEN");
  });

  it("includes audience for replenishment and queue", () => {
    const shared = {
      zoneCode: "UAE",
      planCode: "MONTHLY_65",
      audience: "MEN" as const,
      customerAddressId: "addr",
      consentTextVersion: "from-legal",
      consentTextHash: "h".repeat(64),
      allowedVariantIds: ["v-high", "v-cheap"],
      queueLimit: 12,
    };
    expect(
      buildRegisterBody({ ...shared, mode: "QUEUE", variantIds: ["v-high"] }).audience,
    ).toBe("MEN");
    const queue = buildRegisterBody({ ...shared, mode: "QUEUE", variantIds: ["v-cheap", "v-high"] });
    expect(queue.audience).toBe("MEN");
    expect(queue.variantIds).toEqual(["v-cheap", "v-high"]);
    expect(registrationFingerprint(queue)).not.toBe(
      registrationFingerprint({ ...queue, audience: "WOMEN" }),
    );
  });

  it("keeps the queue at the market's limit", () => {
    const allowed = new Set(Array.from({ length: 21 }, (_, index) => `v${index}`));
    let selected: string[] = [];
    for (let index = 0; index < 20; index += 1) {
      selected = selectVariant("QUEUE", selected, `v${index}`, allowed, 20);
    }
    expect(selected).toHaveLength(20);
    expect(() => selectVariant("QUEUE", selected, "v20", allowed, 20)).toThrow(/20 fragrances/);
    expect(() => selectVariant("QUEUE", selected.slice(0, 6), "v20", allowed, 6)).toThrow(/6 fragrances/);
    expect(() =>
      buildRegisterBody({
        zoneCode: "UAE",
        planCode: "MONTHLY_65",
        mode: "QUEUE",
        audience: "MEN",
        variantIds: [...allowed],
        customerAddressId: "addr",
        consentTextVersion: "from-legal",
        consentTextHash: "h".repeat(64),
        allowedVariantIds: [...allowed],
        queueLimit: 20,
      }),
    ).toThrow(/20 fragrances/);
  });

  it("removes picks that are not eligible for the new audience", () => {
    const result = retainAudienceSelections(["men", "uni", "women"], ["uni", "women"]);
    expect(result).toEqual({ selected: ["uni", "women"], removed: 1 });
    expect(audienceChangeNotice(1)).toMatch(/not available for this audience/);
  });

  it("reuses an idempotency key and issues a new one for another signup", () => {
    const store = memoryStore();
    const body = buildRegisterBody({
      zoneCode: "UAE",
      planCode: "MONTHLY_65",
      mode: "QUEUE",
      audience: "MEN",
      variantIds: ["v-high"],
      customerAddressId: "addr",
      consentTextVersion: "from-legal",
      consentTextHash: "h".repeat(64),
      allowedVariantIds: ["v-high"],
      queueLimit: 12,
    });
    const fingerprint = registrationFingerprint(body);
    const first = registrationIdempotencyKey(fingerprint, store);
    expect(registrationIdempotencyKey(fingerprint, store)).toBe(first);
    expect(replaceRegistrationIdempotencyKey(fingerprint, store)).not.toBe(first);
  });

  it("describes a pending registration without payment or renewal", () => {
    const lines = registrationSuccessCopy({
      planName: "Monthly",
      amount: "100.00",
      currencyCode: "AED",
      mode: "QUEUE",
      fragranceNames: ["Rose"],
    });
    const text = lines.join(" ");
    expect(text).toContain("Pending activation");
    expect(text).toContain(`Total ${aed("100.00")}/month`);
    expect(text).toContain("Shipping included");
    expect(text).toContain("Rose");
    expect(() => assertNoBillingCopy(text)).not.toThrow();
  });

  it("accepts only an available published agreement", () => {
    const published = {
      available: true,
      version: "market-live-1",
      text: "Exact published wording.",
      textHash: "h".repeat(64),
      publishedAt: "2026-10-20T09:00:00.000Z",
    };
    // Without the hash of the exact wording, a document cannot be accepted.
    expect(activeRegistrationConsent({ ...published, textHash: null })).toBeNull();
    expect(activeRegistrationConsent(published)).toEqual({
      version: "market-live-1",
      text: "Exact published wording.",
      textHash: "h".repeat(64),
      textLanguage: null,
      publishedAt: "2026-10-20T09:00:00.000Z",
    });
    expect(
      activeRegistrationConsent({
        available: false,
        version: "draft-1",
        text: "Draft wording must stay hidden.",
        publishedAt: null,
      }),
    ).toBeNull();
    expect(
      activeRegistrationConsent({
        available: true,
        version: null,
        text: null,
        publishedAt: null,
      }),
    ).toBeNull();
  });

  it("throws keyed rule errors that read in the page's language", async () => {
    const allowed = new Set(["a"]);
    let caught: unknown;
    try {
      selectVariant("QUEUE", [], "missing", allowed, 12);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(SubscriptionRuleError);
    expect((caught as SubscriptionRuleError).messageKey).toBe("subs.rule.notOnPlan");
    const ar = await getTranslator("ar");
    expect(getUserFacingErrorMessage(caught, "fallback", ar)).toBe(ar("subs.rule.notOnPlan"));
    expect(getUserFacingErrorMessage(caught, "fallback", ar)).not.toMatch(/[A-Za-z]/);

    const body = {
      zoneCode: "UAE",
      planCode: "MONTHLY_65",
      mode: "QUEUE" as const,
      variantIds: [],
      customerAddressId: "addr",
      consentTextVersion: "v1",
      consentTextHash: "h".repeat(64),
      allowedVariantIds: [],
      queueLimit: 12,
    };
    for (const [input, key] of [
      [{ ...body, audience: "ANY" as never }, "subs.rule.chooseAudience"],
      [{ ...body, audience: "MEN" as const }, "subs.rule.addOne"],
    ] as const) {
      expect(() => buildRegisterBody(input)).toThrow(expect.objectContaining({ messageKey: key }));
    }
  });

  it("words prices and notices in the page's language", async () => {
    const ar = await getTranslator("ar");
    const lines = subscriptionPriceLines({ amount: "65.00", currencyCode: "AED", monthlyTotal: "65.00" }, ar);
    expect(lines).toMatchObject({ available: true, shipping: ar("subs.price.shippingIncluded") });
    expect(audienceChangeNotice(2, ar)).toBe(ar("subs.audienceRemoved", { count: 2 }));
    expect(audienceChangeNotice(2)).toBe("2 picks were removed because they are not available for this audience.");
  });
});
