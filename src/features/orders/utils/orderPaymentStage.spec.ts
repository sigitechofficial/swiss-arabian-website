import { describe, expect, it } from "vitest";
import { createTranslator, loadMessages, withoutBidiIsolates } from "@/lib/i18n/messages";
import { orderPaymentStage, orderPaymentStageText } from "./orderPaymentStage";

const CARD = { providerCode: "stripe", methodCode: "stripe_card" };
const CASH = { providerCode: "cod", methodCode: "cash_on_delivery" };
const STORED = { providerCode: "platform_stored_value", methodCode: "stored_value" };
const EXCHANGE = { providerCode: "platform_exchange", methodCode: "exchange_credit" };
const order = (selectedPaymentMethod: typeof CARD, paymentStatus: string, totals = {}) => ({
  selectedPaymentMethod,
  paymentStatus,
  totals: { total: "125", ...totals },
});
const say = async (language: "en" | "ar" | "fr", ...args: Parameters<typeof order>) => {
  const placed = order(...args);
  const t = createTranslator(language, await loadMessages(language));
  return withoutBidiIsolates(orderPaymentStageText(placed, orderPaymentStage(placed), t, language, (amount) => `AED ${amount}`));
};

describe("what an order says about its payment (UAE-G1484)", () => {
  it.each([
    [CARD, "PAID", {}, "Payment received"],
    [CARD, "PARTIALLY_REFUNDED", {}, "Payment received"],
    [CARD, "AUTHORIZED", {}, "Payment approved"],
    [CARD, "PENDING", {}, "Waiting for your payment"],
    [CARD, "FAILED", {}, "Payment not completed"],
    // A cash order stands at AUTHORIZED from the start: nobody has paid yet.
    [CASH, "AUTHORIZED", {}, "Pay AED 125 on delivery"],
    [CASH, "PENDING", {}, "Pay AED 125 on delivery"],
    [CASH, "AUTHORIZED", { giftCardApplied: "40", amountPayable: "85" }, "Pay AED 85 on delivery"],
    [CASH, "PAID", {}, "Payment received"],
    [CARD, "PAID", { storeCreditApplied: "40", amountPayable: "85" }, "Payment received"],
    [STORED, "PAID", { giftCardApplied: "125", amountPayable: "0" }, "Paid by gift card"],
    [STORED, "PAID", { storeCreditApplied: "125", amountPayable: "0" }, "Paid with store credit"],
  ])("%o %s %o: %s", async (method, status, totals, words) => {
    expect(await say("en", method, status, totals)).toBe(words);
  });

  it("an exchange its returned item covers took no payment", () => {
    expect(orderPaymentStage(order(EXCHANGE, "PAID"))).toBe("settled");
  });

  it("a newer status than the order's own counts", () => {
    expect(orderPaymentStage(order(CARD, "PENDING"), "PAID")).toBe("received");
  });

  it("an order that waits for a bank transfer says so, until the money is there", async () => {
    const method = { providerCode: "bank_transfer", methodCode: "bank_transfer" };
    const placed = { ...order(method, "PENDING"), bankTransfer: { lastDay: "2026-12-31" } as never };
    expect(orderPaymentStage(placed)).toBe("transfer");
    const t = createTranslator("en", await loadMessages("en"));
    expect(orderPaymentStageText(placed, "transfer", t, "en", String)).toBe("Waiting for your bank transfer");
    expect(orderPaymentStage(placed, "PAID")).toBe("received");
    expect(orderPaymentStage(placed, "CANCELLED")).toBe("failed");
  });

  it("in the other languages", async () => {
    expect(await say("ar", CASH, "AUTHORIZED")).toBe("ادفع AED 125 عند الاستلام");
    expect(await say("fr", CASH, "AUTHORIZED")).toBe("AED 125 à payer à la livraison");
    expect(await say("fr", CARD, "PAID")).toBe("Paiement reçu");
  });
});
