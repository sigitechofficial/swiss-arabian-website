import { describe, expect, it } from "vitest";
import { payTitle } from "./CheckoutSections";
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
