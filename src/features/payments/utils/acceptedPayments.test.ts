import { describe, expect, it } from "vitest";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";
import { createTranslator } from "@/lib/i18n/messages";
import { NO_PAYMENT_BADGE_GROUPS } from "@/lib/site/siteIntegrations.types";
import { acceptedPaymentItems } from "./acceptedPayments";

/** The text without the bidi isolates the translator puts around inserted values. */
const plain = (text: string) => text.replace(/[\u2066-\u2069]/g, "");

const t = {
  en: createTranslator("en", en as never),
  ar: createTranslator("ar", ar as never),
  fr: createTranslator("fr", fr as never),
};
const NAMES = { VISA: "Visa", MASTERCARD: "Mastercard", AMEX: "American Express", APPLE_PAY: "Apple Pay", TABBY: "Tabby" };

describe("account Payments: accepted at checkout, from the market's setup (UAE-G1230)", () => {
  it("a market with cards, Apple Pay, Tabby and cash on delivery shows each", () => {
    const items = acceptedPaymentItems(
      { cards: ["VISA", "MASTERCARD", "AMEX"], wallets: ["APPLE_PAY"], payLater: ["TABBY"], cashOnDelivery: true },
      NAMES,
      t.en,
    );
    expect(items.map((item) => item.key)).toEqual(["cards", "wallets", "TABBY", "cash"]);
    expect(plain(items[0].body)).toBe("Visa, Mastercard, American Express — paid on a secure page.");
    expect(items[1].title).toBe("Apple Pay");
  });

  it("a market without Tabby or cash on delivery never names them", () => {
    const items = acceptedPaymentItems(
      { cards: ["VISA", "MASTERCARD"], wallets: [], payLater: [], cashOnDelivery: false },
      NAMES,
      t.en,
    );
    expect(items.map((item) => item.key)).toEqual(["cards"]);
    expect(JSON.stringify(items)).not.toMatch(/Tabby|Cash on delivery/);
  });

  it("nothing set up: no items (the page shows no block, never a default list)", () => {
    expect(acceptedPaymentItems(NO_PAYMENT_BADGE_GROUPS, {}, t.en)).toEqual([]);
  });

  it("Arabic keeps the cards' Latin names with the Arabic comma; a third language works too", () => {
    const groups = { cards: ["VISA", "AMEX"], wallets: [], payLater: [], cashOnDelivery: false };
    expect(plain(acceptedPaymentItems(groups, NAMES, t.ar)[0].body)).toBe("Visa، American Express، والدفع عبر صفحة آمنة.");
    expect(plain(acceptedPaymentItems(groups, NAMES, t.fr)[0].body)).toBe("Visa, American Express — payé sur une page sécurisée.");
  });

  it("an older backend without names: each code's tidy label", () => {
    const groups = { cards: ["VISA", "AMEX"], wallets: [], payLater: ["TAMARA"], cashOnDelivery: false };
    const items = acceptedPaymentItems(groups, {}, t.en);
    expect(plain(items[0].body)).toBe("Visa, Amex — paid on a secure page.");
    expect(items[1].title).toBe("Tamara");
  });
});
