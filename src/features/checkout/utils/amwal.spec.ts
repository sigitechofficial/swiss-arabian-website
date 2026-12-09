import { describe, expect, it } from "vitest";
import { isAmwalCheckoutUrl, isAmwalPaymentMethod } from "./amwal";
import { paymentMethodNote, usesHostedRedirect } from "./methodLabels";

describe("amwal", () => {
  it("recognises Amwal by its codes", () => {
    expect(isAmwalPaymentMethod({ providerCode: "amwal", methodCode: "amwal_checkout" })).toBe(true);
    expect(isAmwalPaymentMethod({ providerCode: "", methodCode: "amwal_checkout" })).toBe(true);
    expect(isAmwalPaymentMethod({ providerCode: "telr", methodCode: "telr_card" })).toBe(false);
  });

  it("only trusts HTTPS amwal.tech pages", () => {
    expect(isAmwalCheckoutUrl("https://pay.sa.amwal.tech/payment-link/x")).toBe(true);
    expect(isAmwalCheckoutUrl("http://pay.sa.amwal.tech/payment-link/x")).toBe(false);
    expect(isAmwalCheckoutUrl("https://amwal.tech.evil.example/x")).toBe(false);
    expect(isAmwalCheckoutUrl("https://notamwal.tech/x")).toBe(false);
    expect(isAmwalCheckoutUrl(null)).toBe(false);
    expect(isAmwalCheckoutUrl("not a url")).toBe(false);
  });

  it("is a hosted redirect with its own note", () => {
    const method = { providerCode: "amwal", methodCode: "amwal_checkout", requiresRedirect: false };
    expect(usesHostedRedirect(method)).toBe(true);
    const t = ((key: string) => key) as never;
    expect(paymentMethodNote(method as never, t)).toBe("checkout.method.amwalNote");
  });
});
