import { describe, expect, it } from "vitest";
import { createTranslator, englishTranslator } from "@/lib/i18n/messages";
import ar from "@/messages/ar.json";
import { orderPaidWithText, orderPaymentText } from "./paidWithText";
import { paymentMethodNote } from "@/features/checkout/utils/methodLabels";

const t = englishTranslator;
const GATEWAY = /stripe|paymob|telr/i;

describe("orderPaidWithText (D201)", () => {
  const applePay = {
    kind: "APPLE_PAY",
    brand: "visa",
    last4: "4242",
    label: "Apple Pay · Visa •••• 4242",
    labels: { en: "Apple Pay · Visa •••• 4242", ar: "Apple Pay · Visa •••• 4242" },
  };

  it("says how the order was paid, before the option's name", () => {
    expect(
      orderPaidWithText(
        { providerCode: "stripe", methodCode: "stripe_card", displayName: "Card (Stripe)", paidWith: applePay },
        t,
        "ar",
      ),
    ).toBe("Apple Pay · Visa •••• 4242");
    expect(
      orderPaidWithText(
        {
          providerCode: "tabby",
          methodCode: "tabby_installments",
          paidWith: { kind: "TABBY", brand: null, last4: null, label: "Tabby", labels: { en: "Tabby", ar: "تابي" } },
        },
        t,
        "ar",
      ),
    ).toBe("تابي");
  });

  it("falls back to the card that paid, then the option's name in the page's language", () => {
    expect(
      orderPaidWithText({ providerCode: "stripe", methodCode: null, card: { brand: "visa", last4: "4242" } }, t, "en"),
    ).toBe("\u2068Visa\u2069 \u2066•••• 4242\u2069"); // name and number isolated (UAE-G1303)
    const cod = {
      providerCode: "cod",
      methodCode: "cash_on_delivery",
      displayName: "Cash on Delivery",
      displayNames: { en: "Cash on Delivery", ar: "الدفع عند الاستلام" },
    };
    expect(orderPaidWithText(cod, t, "ar")).toBe("الدفع عند الاستلام");
    expect(orderPaidWithText(cod, t, "fr")).toBe("Cash on Delivery");
    expect(
      orderPaidWithText({ providerCode: "smoke_payment", methodCode: "test_pay", displayName: "Test Payment (dev only)" }, t, "en"),
    ).toBe("Test Payment (dev only)");
  });

  it("never names a gateway: an unnamed card option reads Card", () => {
    for (const providerCode of ["stripe", "paymob", "telr"]) {
      const text = orderPaidWithText({ providerCode, methodCode: null }, t, "en");
      expect(text).toBe("Card");
      expect(GATEWAY.test(text)).toBe(false);
    }
    expect(orderPaidWithText({ providerCode: null, methodCode: "telr_card" }, createTranslator("ar", ar), "ar")).toBe("بطاقة");
  });

  it("renders a dash without a method", () => {
    expect(orderPaidWithText(null, t, "en")).toBe("—");
  });

  it("shows the cards a checkout option takes, not its gateway", () => {
    const option = (providerCode: string, methodCode: string, acceptedCardBrands?: string[]) =>
      ({ providerCode, methodCode, displayName: "Card", acceptedCardBrands }) as Parameters<
        typeof paymentMethodNote
      >[0];
    for (const note of [
      paymentMethodNote(option("stripe", "stripe_card", ["VISA", "MASTERCARD", "AMEX"]), t),
      paymentMethodNote(option("paymob", "card", ["VISA", "MASTERCARD", "AMEX", "JAYWAN"]), t),
      paymentMethodNote(option("telr", "telr_card"), t),
    ]) {
      expect(GATEWAY.test(note)).toBe(false);
      expect(note).not.toBe("");
    }
    // D218: the market's own cards, in the admin's order.
    // UAE-G1230: named by the backend's card catalogue, as each scheme writes itself ("mada").
    expect(
      paymentMethodNote(
        {
          ...option("paymob", "card", ["MADA", "VISA"]),
          acceptedCards: [
            { code: "MADA", name: "mada" },
            { code: "VISA", name: "Visa" },
          ],
        } as Parameters<typeof paymentMethodNote>[0],
        t,
      ),
    ).toBe("mada, Visa");
    // An older backend sends codes only: the code's tidy label, never a name kept here.
    expect(paymentMethodNote(option("paymob", "card", ["MADA", "VISA"]), t)).toBe("Mada, Visa");
    // A card method listing no cards names none (never a guessed list).
    expect(paymentMethodNote(option("stripe", "stripe_card", []), t)).toBe("");
  });
});

// QA 18 Dec: a gift card paid everything, yet the order page said "Payment: Test payment".
describe("orderPaymentText", () => {
  const storedValue = { providerCode: "platform_stored_value", methodCode: "stored_value", displayName: null };
  it("names the gift card and / or points that paid an order in full", () => {
    const paid = (giftCardApplied: string, loyaltyApplied: string) =>
      orderPaymentText({ selectedPaymentMethod: storedValue as never, totals: { giftCardApplied, loyaltyApplied } }, t, "en");
    expect(paid("126.00", "0")).toBe("Paid by gift card");
    expect(paid("0", "40.00")).toBe("Paid with reward points");
    expect(paid("86.00", "40.00")).toBe("Paid by gift card and reward points");
  });

  it("names store credit, alone or with a gift card and points", () => {
    const paid = (storeCreditApplied: string, giftCardApplied = "0", loyaltyApplied = "0") =>
      orderPaymentText(
        { selectedPaymentMethod: storedValue as never, totals: { giftCardApplied, loyaltyApplied, storeCreditApplied } },
        t,
        "en",
      );
    expect(paid("126.00")).toBe("Paid with store credit");
    expect(paid("26.00", "100.00")).toBe("Paid with a gift card and store credit");
    expect(paid("26.00", "0", "100.00")).toBe("Paid with reward points and store credit");
    expect(paid("26.00", "50.00", "50.00")).toBe("Paid with a gift card, reward points and store credit");
  });

  it("names the exchange credit that paid a replacement order in full, in the page's language", () => {
    const order = { selectedPaymentMethod: { providerCode: "platform_exchange", methodCode: "exchange_credit" } as never };
    expect(orderPaymentText(order, t, "en")).toBe("Exchange credit");
    expect(orderPaymentText(order, createTranslator("ar", ar), "ar")).toBe("رصيد الاستبدال");
  });

  it("any other order is named by its payment method", () => {
    const method = { providerCode: "smoke_payment", methodCode: "test_pay", displayName: "Test payment" };
    expect(orderPaymentText({ selectedPaymentMethod: method as never, totals: { giftCardApplied: "50.00" } }, t, "en")).toBe(
      orderPaidWithText(method as never, t, "en"),
    );
  });
});
