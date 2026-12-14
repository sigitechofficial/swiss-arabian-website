import { describe, expect, it } from "vitest";
import { payNote, payTitle } from "./CheckoutSections";
import type { PayRow } from "@/features/checkout/utils/paymentOptions";

const stripeCard = { methodType: "CARD", providerCode: "stripe" } as unknown as PayRow["method"];
const t = ((key: string) => key) as never;

// Azure dev QA-27: Sapil titled Apple Pay and Google Pay "Credit or debit card" (their rows carry
// the Stripe card method).
describe("Sapil payment row titles", () => {
  it("names wallets by the wallet, not the card method they carry", () => {
    expect(payTitle({ kind: "apple_pay", method: stripeCard } as PayRow, t)).toBe("checkout.payApple");
    expect(payTitle({ kind: "google_pay", method: stripeCard } as PayRow, t)).toBe("checkout.payGoogle");
    expect(payTitle({ kind: "card", method: stripeCard } as PayRow, t)).toBe("checkout.payCard");
  });
});

// Owner, 2026-12-14: the Apple Pay / Google Pay row paid on the gateway's own page carries the same
// line as Swiss Arabian's, in both brands.
describe("Sapil note for Apple Pay / Google Pay paid on the gateway's page (D195)", () => {
  const paymobWallets = {
    providerCode: "paymob",
    methodCode: "apple_google_pay",
    methodType: "WALLET",
    requiresRedirect: true,
  } as unknown as PayRow["method"];
  const otherRedirect = { providerCode: "telr", methodCode: "card", requiresRedirect: true } as unknown as PayRow["method"];

  it("says the shopper pays with Apple Pay or Google Pay on a secure payment page", () => {
    expect(payNote({ kind: "method", method: paymobWallets } as PayRow, t)).toBe("checkout.payWalletPageNote");
  });

  it("other methods paid on a gateway's page keep the general line", () => {
    expect(payNote({ kind: "method", method: otherRedirect } as PayRow, t)).toBe("checkout.payRedirectNote");
  });
});
