import { describe, expect, it } from "vitest";
import type { PaymentMethodOption } from "../types/checkout";
import { isPaymobCardMethod, isPaymobWalletMethod, paymentMethodNote, usesHostedRedirect, usesInlineCardForm } from "./methodLabels";
import { defaultRowKey, paymentGroups } from "./paymentOptions";

/** D195: Paymob's Apple Pay / Google Pay, paid on Paymob's checkout page (as on Shopify). */
function method(partial: Partial<PaymentMethodOption>): PaymentMethodOption {
  return {
    zonePaymentMethodId: "z",
    paymentMethodId: "p",
    providerCode: "",
    methodCode: "",
    displayName: "",
    isDefault: false,
    ...partial,
  };
}

const paymobCard = method({ zonePaymentMethodId: "z-paymob", providerCode: "paymob", methodCode: "card", methodType: "CARD", displayName: "Card" });
const paymobWallets = method({
  zonePaymentMethodId: "z-paymob-wallets",
  providerCode: "paymob",
  methodCode: "apple_google_pay",
  methodType: "WALLET",
  displayName: "Apple Pay / Google Pay",
  requiresRedirect: true,
});
const stripe = method({ zonePaymentMethodId: "z-stripe", providerCode: "stripe", methodCode: "stripe_card", displayName: "Card" });
const cod = method({ zonePaymentMethodId: "z-cod", providerCode: "cod", methodCode: "cod", displayName: "Cash on delivery" });

const keys = (methods: PaymentMethodOption[], wallets = { apple: true, google: true }) =>
  paymentGroups(methods, { state: "idle" }, "en", { state: "idle" }, undefined, wallets)
    .flatMap((group) => group.rows)
    .map((row) => row.key);

describe("Paymob Apple Pay / Google Pay", () => {
  it("is told apart from Paymob's card", () => {
    expect(isPaymobWalletMethod(paymobWallets)).toBe(true);
    expect(isPaymobCardMethod(paymobWallets)).toBe(false);
    expect(isPaymobCardMethod(paymobCard)).toBe(true);
    expect(usesInlineCardForm(paymobWallets)).toBe(false);
    expect(usesHostedRedirect(paymobWallets)).toBe(true);
    expect(defaultRowKey(paymobWallets)).toBe("z-paymob-wallets");
    expect(defaultRowKey(paymobCard)).toBe("card@paymob");
    // D201: shoppers never see the gateway that takes the payment.
    expect(paymentMethodNote(paymobWallets)).toMatch(/Apple Pay or Google Pay/);
    expect(paymentMethodNote(paymobWallets)).not.toMatch(/Paymob/i);
  });

  it("one row after the card, as on Shopify, when this device has a wallet", () => {
    expect(keys([paymobCard, paymobWallets, cod])).toEqual(["card@paymob", "z-paymob-wallets", "z-cod"]);
    expect(keys([paymobCard, paymobWallets, cod], { apple: true, google: false })).toContain("z-paymob-wallets");
  });

  it("shows both wallets' marks, as the shop's Paymob option does; Stripe's rows one each", () => {
    const rows = (methods: PaymentMethodOption[]) =>
      paymentGroups(methods, { state: "idle" }, "en", { state: "idle" }, undefined, { apple: true, google: true }).flatMap(
        (group) => group.rows,
      );
    expect(rows([paymobCard, paymobWallets]).find((row) => row.key === "z-paymob-wallets")?.wallets).toEqual(["apple", "google"]);
    expect(rows([paymobCard]).find((row) => row.key === "card@paymob")?.wallets).toBeUndefined();
    const stripeRows = rows([stripe]);
    expect(stripeRows.find((row) => row.kind === "apple_pay")?.wallets).toEqual(["apple"]);
    expect(stripeRows.find((row) => row.kind === "google_pay")?.wallets).toEqual(["google"]);
  });

  it("is not listed on a device without Apple Pay or Google Pay", () => {
    expect(keys([paymobCard, paymobWallets, cod], { apple: false, google: false })).toEqual(["card@paymob", "z-cod"]);
  });

  it("never lists a wallet twice: the market's default and order decide between Stripe and Paymob", () => {
    // Paymob wallets listed ahead of Stripe: Paymob's row, not Stripe's wallet rows.
    expect(keys([paymobCard, paymobWallets, stripe])).toEqual(["card@paymob", "z-paymob-wallets"]);
    // Stripe ahead: Stripe's Apple Pay and Google Pay rows, no Paymob wallet row.
    expect(keys([stripe, paymobCard, paymobWallets])).toEqual([
      "card@stripe",
      "apple_pay@stripe",
      "google_pay@stripe",
    ]);
    // The default method goes first, wherever it is listed.
    expect(keys([stripe, paymobCard, { ...paymobWallets, isDefault: true }])).toEqual([
      "card@stripe",
      "z-paymob-wallets",
    ]);
  });

  it("the wallet row keeps its own name (not 'Credit or debit card')", () => {
    const row = paymentGroups([paymobCard, paymobWallets], { state: "idle" }, "en")
      .flatMap((group) => group.rows)
      .find((r) => r.key === "z-paymob-wallets");
    expect(row).toMatchObject({ kind: "method", title: "Apple Pay / Google Pay" });
  });
});
