import { formatMoney } from "@/lib/format/money";
import type { Translator } from "@/lib/i18n/messages";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import { nameInLanguage } from "@/lib/i18n/nameByLanguage";
import type { DeliveryMethodOption, OrderMethodSummary, PaymentMethodOption } from "../types/checkout";
import { isTabbyPaymentMethod } from "./tabby";
import { isTamaraPaymentMethod } from "./tamara";
import { isAmwalPaymentMethod } from "./amwal";
import { deliveryDaysParts } from "@/lib/format/deliveryDays";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";

function titleCase(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// ─── Payment ────────────────────────────────────────────────────────────────

export function isStripePaymentMethod(
  method: Pick<PaymentMethodOption, "providerCode" | "methodCode">,
): boolean {
  return (
    method.providerCode?.toLowerCase() === "stripe" ||
    method.methodCode?.toLowerCase() === "stripe_card"
  );
}

/** Paymob's Apple Pay / Google Pay method (D195): paid on Paymob's checkout page, as on Shopify. */
export const PAYMOB_WALLET_METHOD_CODE = "apple_google_pay";

/** A method, an order's method summary, or a checkout session's selection (codes may be null). */
type MethodCodes = { providerCode?: string | null; methodCode?: string | null };

export function isPaymobWalletMethod(method: MethodCodes): boolean {
  return (
    method.providerCode?.toLowerCase() === "paymob" &&
    method.methodCode?.toLowerCase() === PAYMOB_WALLET_METHOD_CODE
  );
}

/** Paymob's card method: its card form (Pixel) on our checkout. Every Paymob method but the wallets. */
export function isPaymobCardMethod(method: MethodCodes): boolean {
  return method.providerCode?.toLowerCase() === "paymob" && !isPaymobWalletMethod(method);
}

/**
 * Methods are told apart by their codes and `methodType`, never by their
 * name: names follow the shopper's language (and admins can rename them).
 */
function methodCodes(method: Pick<PaymentMethodOption, "providerCode" | "methodCode">): string {
  return `${method.providerCode ?? ""} ${method.methodCode ?? ""}`.toLowerCase();
}

export function isSmokePaymentMethod(
  method: Pick<PaymentMethodOption, "providerCode" | "methodCode">,
): boolean {
  const codes = methodCodes(method);
  return codes.includes("smoke") || codes.includes("test_pay");
}

export function isTelrPaymentMethod(
  method: Pick<PaymentMethodOption, "providerCode" | "methodCode">,
): boolean {
  return methodCodes(method).includes("telr");
}

/** Cash on delivery: by `methodType`, else (older answers) by its codes. */
export function isCashPaymentMethod(
  method: Pick<PaymentMethodOption, "providerCode" | "methodCode" | "methodType">,
): boolean {
  const type = method.methodType?.toUpperCase();
  if (type) return type === "CASH_ON_DELIVERY";
  return /cod|cash/.test(methodCodes(method));
}

/** Card-type methods (cards and card wallets): by `methodType`, else by their codes. */
function isCardPaymentMethod(
  method: Pick<PaymentMethodOption, "providerCode" | "methodCode" | "methodType">,
): boolean {
  const type = method.methodType?.toUpperCase();
  if (type) return type === "CARD" || type === "APPLE_PAY" || type === "GOOGLE_PAY";
  return usesInlineCardForm(method) || isTelrPaymentMethod(method) || /card/.test(methodCodes(method));
}

/** Card iframes (Stripe / Paymob). Test Payment skips this and goes to confirmation. */
export function usesInlineCardForm(
  method: Pick<PaymentMethodOption, "providerCode" | "methodCode">,
): boolean {
  if (isSmokePaymentMethod(method)) return false;
  return isStripePaymentMethod(method) || isPaymobCardMethod(method);
}

/** Hosted redirect gateways (Telr HPP, Tabby, Tamara, Amwal, and any method flagged `requiresRedirect`). */
export function usesHostedRedirect(
  method: Pick<PaymentMethodOption, "providerCode" | "methodCode" | "requiresRedirect">,
): boolean {
  if (isSmokePaymentMethod(method) || usesInlineCardForm(method)) return false;
  return (
    Boolean(method.requiresRedirect) ||
    isTelrPaymentMethod(method) ||
    isTabbyPaymentMethod(method) ||
    isTamaraPaymentMethod(method) ||
    isAmwalPaymentMethod(method)
  );
}

export type PaymentStepKind = "card" | "tabby" | "tamara" | "cash";

/**
 * The ways to pay this checkout really offers, in a fixed order, for the step
 * hint ("Card, Tabby, Tamara or cash"). Built from the market's live methods: nothing
 * the shopper can't pick (SE-8). Test Payment is not a way to pay.
 */
export function paymentStepKinds(methods: PaymentMethodOption[]): PaymentStepKind[] {
  const live = methods.filter((m) => m.isEnabled !== false && !isSmokePaymentMethod(m));
  const kinds = new Set<PaymentStepKind>();
  for (const method of live) {
    if (isTabbyPaymentMethod(method)) kinds.add("tabby");
    else if (isTamaraPaymentMethod(method)) kinds.add("tamara");
    else if (isCashPaymentMethod(method)) kinds.add("cash");
    else if (isCardPaymentMethod(method)) kinds.add("card");
  }
  return (["card", "tabby", "tamara", "cash"] as const).filter((kind) => kinds.has(kind));
}

/** Backend default first, skipping anything explicitly disabled. */
export function pickDefaultPaymentMethod(
  methods: PaymentMethodOption[],
): PaymentMethodOption | undefined {
  const enabled = methods.filter((m) => m.isEnabled !== false);
  const pool = enabled.length ? enabled : methods;
  return pool.find((m) => m.isDefault) ?? pool[0];
}

export function paymentMethodNote(method: PaymentMethodOption, t: Translator = pageTranslator()): string {
  // Provider and card scheme names are the same in every language.
  if (isStripePaymentMethod(method)) {
    return "Stripe · Visa, Mastercard, Amex";
  }
  if (isPaymobWalletMethod(method)) {
    return t("checkout.method.paymobWalletNote");
  }
  if (method.providerCode?.toLowerCase() === "paymob") {
    return "Paymob · Visa, Mastercard, Amex, Jaywan";
  }
  if (isTelrPaymentMethod(method)) {
    return t("checkout.method.telrNote");
  }
  if (isTabbyPaymentMethod(method)) {
    // Tabby QA: no plan caption. Tabby offers more plans than Pay in 4 (some
    // with a fee); the Tabby snippet under the method shows the real ones.
    return "";
  }
  if (isTamaraPaymentMethod(method)) {
    return t("checkout.method.tamaraNote");
  }
  if (isAmwalPaymentMethod(method)) {
    return t("checkout.method.amwalNote");
  }
  if (method.requiresRedirect) {
    return t("checkout.method.redirectNote");
  }
  return "";
}

// ─── Delivery ───────────────────────────────────────────────────────────────

/** The method's estimate in the language's own sentence; numbers formatted by `lib/format/deliveryDays`. */
export function deliveryEta(
  method: DeliveryMethodOption,
  t: Translator = pageTranslator(),
  locale: string = DEFAULT_LOCALE,
): string {
  const estimate = { min: method.metadata?.estimatedMinDays, max: method.metadata?.estimatedMaxDays };
  const parts = deliveryDaysParts(estimate, locale);
  if (!parts) return "";
  if (!parts.single) return t("checkout.delivery.etaRange", { min: parts.min, max: parts.max });
  return t("checkout.delivery.etaDays", { count: Math.trunc(Number(estimate.max ?? estimate.min)) });
}

/**
 * The guide says a `null` fee is "free / TBD". The backend sends it when the market has no fee
 * configured, and then keeps the session's previous shipping amount, so "Free" could be wrong.
 * Only an explicit 0 is labelled "Free"; a missing fee shows no price (the summary shows the real amount).
 */
export function deliveryFeeLabel(
  method: DeliveryMethodOption,
  currency: string | null,
  t: Translator = pageTranslator(),
): string {
  if (method.estimatedFee == null || method.estimatedFee.trim() === "") return "";
  const fee = Number(method.estimatedFee);
  if (!Number.isFinite(fee)) return "";
  return fee > 0 ? formatMoney(fee, currency) : t("orders.free");
}

// ─── Order summaries (confirmation page) ────────────────────────────────────

export function orderPaymentLabel(
  method: (OrderMethodSummary & { providerCode: string | null }) | null,
  // Required (D142): the page's translator and language, so a name is never English on an
  // Arabic page because a caller left them out.
  t: Translator,
  language: string | null,
): string {
  if (!method) return "—";
  // The backend sends the method's name in every language; codes are a fallback only.
  const displayName = nameInLanguage(method.displayNames, language, method.displayName);
  if (displayName) return displayName;
  const provider = method.providerCode?.toLowerCase();
  // Brand names, the same in every language.
  if (isPaymobWalletMethod(method)) return "Apple Pay / Google Pay";
  if (provider === "paymob") return t("checkout.method.cardVia", { provider: "Paymob" });
  if (provider === "stripe") return t("checkout.method.cardVia", { provider: "Stripe" });
  return titleCase(method.methodCode ?? method.providerCode ?? "") || "—";
}

/**
 * The order's delivery method in the page's language (the backend's names);
 * without them, built from its code: `iq_fulfillment` + `iq_standard` → "Standard delivery".
 */
export function orderDeliveryLabel(
  method: (OrderMethodSummary & { partnerCode: string | null }) | null,
  // Required (D142): the page's translator and language, so a name is never English on an
  // Arabic page because a caller left them out.
  t: Translator,
  language: string | null,
): string {
  const named = method ? nameInLanguage(method.displayNames, language, method.displayName) : "";
  if (named) return named;
  const code = method?.methodCode ?? "";
  if (!code) return t("checkout.delivery.standard");
  // Drop every leading word the method code shares with the partner code:
  // `sapil_demo_courier` + `sapil_demo_standard` → "standard", `smoke_standard` + `smoke_standard_standard` → "standard".
  const partnerParts = (method?.partnerCode ?? "").toLowerCase().split(/[_-]/).filter(Boolean);
  const parts = code.split(/[_-]/).filter(Boolean);
  let shared = 0;
  while (shared < parts.length - 1 && shared < partnerParts.length && parts[shared].toLowerCase() === partnerParts[shared]) {
    shared += 1;
  }
  const trimmed = shared > 0 ? parts.slice(shared).join(" ") : code;
  const label = titleCase(trimmed);
  // The label is built from the method's code (no shopper name was sent).
  return /delivery|shipping|collect/i.test(label) ? label : t("checkout.delivery.named", { name: label });
}

/** "iq_fulfillment" -> "Iq Fulfillment"; used only to tell same-named options apart. */
function partnerLabel(code: string | null | undefined): string {
  return String(code ?? "")
    .replace(/_/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/**
 * Several partners can expose an option with the same name (URD1 had three
 * "Standard delivery" rows). The names arrive in the page's language; when
 * two still collide, the partner's name (a proper name, the same in every
 * language) is added after a "·", never with connector words of another
 * language. Keyed by zoneDeliveryMethodId.
 */
export function deliveryOptionTitles(methods: DeliveryMethodOption[]): Map<string, string> {
  const counts = new Map<string, number>();
  for (const method of methods) {
    counts.set(method.displayName, (counts.get(method.displayName) ?? 0) + 1);
  }
  return new Map(
    methods.map((method) => {
      const partner = partnerLabel(method.partnerCode);
      const title =
        (counts.get(method.displayName) ?? 0) > 1 && partner
          ? `${method.displayName} · ${partner}`
          : method.displayName;
      return [method.zoneDeliveryMethodId, title];
    }),
  );
}
