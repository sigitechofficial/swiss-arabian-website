import type { Translator } from "@/lib/i18n/messages";
import { nameInLanguage } from "@/lib/i18n/nameByLanguage";
import { orderCardLabel } from "./orderCardLabel";

/**
 * D201: how an order was paid, as the backend words it for shoppers in every language
 * ("Apple Pay · Visa •••• 4242", "Visa •••• 4242", "Tabby", "Cash on delivery"). It never
 * names the gateway that took the payment.
 */
export type PaidWithSummary = {
  kind: string;
  brand: string | null;
  last4: string | null;
  /** In the order's language. */
  label: string;
  /** In every language (`{ en, ar, … }`). */
  labels?: Readonly<Record<string, string>> | null;
};

/** What an order answer says about its payment (`selectedPaymentMethod`). */
export type OrderPaymentSummary = {
  providerCode: string | null;
  methodCode: string | null;
  displayName?: string | null;
  displayNames?: Readonly<Record<string, string>> | null;
  card?: { brand: string | null; last4: string | null } | null;
  paidWith?: PaidWithSummary | null;
};

function titleCase(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Gateways shoppers never see named: their unnamed options read "Card". */
const CARD_GATEWAYS = new Set(["stripe", "paymob", "telr"]);

/**
 * "Paid with" for every brand's order pages (confirmation, account order), in the page's
 * language. In order: how the payment was made (D201); the card that paid; the payment
 * option's shopper name; "Card" for an unnamed card gateway. Never a gateway's name.
 */
export function orderPaidWithText(
  method: OrderPaymentSummary | null | undefined,
  // Required (D142): the page's translator and language.
  t: Translator,
  language: string | null,
): string {
  if (!method) return "—";
  const paidWith = method.paidWith;
  if (paidWith?.label) {
    return nameInLanguage(paidWith.labels ?? null, language, paidWith.label) || paidWith.label;
  }
  const card = orderCardLabel(method.card, t("subs.card.card"));
  if (card) return card;
  const named = nameInLanguage(method.displayNames ?? null, language, method.displayName ?? null);
  if (named) return named;
  const codes = `${method.providerCode ?? ""} ${method.methodCode ?? ""}`.toLowerCase();
  if ([...CARD_GATEWAYS].some((gateway) => codes.includes(gateway))) return t("subs.card.card");
  return titleCase(method.methodCode ?? method.providerCode ?? "") || "—";
}

/** The provider code of an order that gift cards, points and / or store credit paid in full (backend's settlement row). */
const STORED_VALUE_PROVIDER = "platform_stored_value";

/** A replacement order the item sent back paid for in full. */
const EXCHANGE_CREDIT_PROVIDER = "platform_exchange";

/** Nothing was left for a payment method to take. */
export function isSettledWithoutPayment(method: OrderPaymentSummary | null | undefined): boolean {
  return method?.providerCode === STORED_VALUE_PROVIDER || method?.providerCode === EXCHANGE_CREDIT_PROVIDER;
}

/**
 * How an order was paid, for its order page: an order that gift cards, reward points and / or store credit paid
 * in full says so (QA 18 Dec: it read "Payment: Test payment", the method picked at checkout, which
 * took nothing); any other order is named by its payment method.
 */
export function orderPaymentText(
  order: {
    selectedPaymentMethod?: OrderPaymentSummary | null;
    totals?: {
      giftCardApplied?: string | null;
      loyaltyApplied?: string | null;
      storeCreditApplied?: string | null;
    } | null;
  },
  t: Translator,
  language: string | null,
): string {
  if (order.selectedPaymentMethod?.providerCode === STORED_VALUE_PROVIDER) {
    const giftCard = Number(order.totals?.giftCardApplied ?? 0) > 0;
    const points = Number(order.totals?.loyaltyApplied ?? 0) > 0;
    if (Number(order.totals?.storeCreditApplied ?? 0) > 0) {
      if (giftCard && points) return t("checkout.confirmation.paidGiftCardPointsAndStoreCredit");
      if (giftCard) return t("checkout.confirmation.paidGiftCardAndStoreCredit");
      return points ? t("checkout.confirmation.paidPointsAndStoreCredit") : t("checkout.confirmation.paidStoreCredit");
    }
    if (giftCard && points) return t("checkout.confirmation.paidGiftCardAndPoints");
    return points ? t("checkout.confirmation.paidPoints") : t("checkout.confirmation.paidGiftCard");
  }
  if (order.selectedPaymentMethod?.providerCode === EXCHANGE_CREDIT_PROVIDER) return t("orders.exchangeCredit");
  return orderPaidWithText(order.selectedPaymentMethod, t, language);
}
