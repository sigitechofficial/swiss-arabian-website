import { readProviderText, type ProviderText } from "./providerText";
import type { PaymentMethodOption } from "../types/checkout";
import { baseLanguage } from "@/lib/i18n/locales";
import type { Translator } from "@/lib/i18n/messages";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import { fromMinorUnits, toDecimalString, toMinorUnits } from "@/lib/format/money";

/**
 * Tamara (BNPL) helpers. Backend contract: provider `tamara`, method
 * `tamara_installments`, hosted checkout on `*.tamara.co`, return to
 * `/payments/tamara/return`. Messages match the backend's own copy.
 */

export type TamaraLang = "en" | "ar";

/** Tamara's wording per language, English always present (see providerText.ts). */
export type TamaraMessage = ProviderText;

/** Pre-check said no, or Tamara isn't offered for this order. */
export const TAMARA_NOT_AVAILABLE_MESSAGE: TamaraMessage = {
  en: "Sorry, Tamara is not available for this order. Please use an alternative payment method.",
  ar: "نأسف، خدمة تمارا غير متاحة لهذا الطلب. الرجاء استخدام طريقة دفع أخرى.",
};

/** Tamara declined the purchase (at start, or on return). */
export const TAMARA_REJECTED_MESSAGE: TamaraMessage = {
  en: "Tamara could not approve this purchase. Please choose another payment method.",
  ar: "لم تتمكن تمارا من الموافقة على هذه العملية. الرجاء اختيار طريقة دفع أخرى.",
};

export const TAMARA_CANCELLED_MESSAGE: TamaraMessage = {
  en: "You cancelled the Tamara payment. Please retry or choose another payment method.",
  ar: "لقد ألغيت الدفع عبر تمارا. فضلاً حاول مجددًا أو اختر طريقة دفع أخرى.",
};

/** Languages Tamara's widget and wording come in; any other page language uses English. */
const TAMARA_LANGUAGES: readonly TamaraLang[] = ["en", "ar"];

export function tamaraLang(locale: string | null | undefined): TamaraLang {
  const base = baseLanguage(locale);
  return TAMARA_LANGUAGES.find((lang) => lang === base) ?? "en";
}

/**
 * The country Tamara's widget is shown for: the market's own (ISO 3166 alpha-2), or null when it
 * is not known. Whether a market offers Tamara at all is the backend's answer (its Tamara account,
 * sent as `paymentPromos.tamara` and as a checkout method), never a list of currencies here.
 */
export function tamaraCountry(countryCode: string | null | undefined): string | null {
  const code = (countryCode ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : null;
}

export function isTamaraPaymentMethod(
  method: Pick<PaymentMethodOption, "providerCode" | "methodCode">,
): boolean {
  return (
    method.providerCode?.toLowerCase() === "tamara" ||
    (method.methodCode ?? "").toLowerCase().startsWith("tamara")
  );
}

/** Widget public key the backend may send on the method (`metadata.tamara.publicKey`); `""` when absent. */
export function tamaraPublicKeyFrom(
  method: Pick<PaymentMethodOption, "metadata"> | null | undefined,
): string {
  const raw = method?.metadata?.tamara;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "";
  const key = (raw as Record<string, unknown>).publicKey;
  return typeof key === "string" ? key.trim() : "";
}

/** Tamara's hosted checkout: https on `tamara.co` or a subdomain (sandbox included). */
export function isTamaraCheckoutUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && /(^|\.)tamara\.co$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

/** Any language map with English (the backend sends every language it has). */
const readMessage = readProviderText;

/** Backend's reason code → the matching default wording. */
export function tamaraMessageForReason(reason: string | null | undefined): TamaraMessage {
  const key = (reason ?? "").trim().toLowerCase();
  if (key === "cancel" || key === "cancelled" || key === "canceled") return TAMARA_CANCELLED_MESSAGE;
  if (key === "declined" || key === "rejected") return TAMARA_REJECTED_MESSAGE;
  return TAMARA_NOT_AVAILABLE_MESSAGE;
}

/**
 * Tamara declined the purchase when the payment was started (never an error to log).
 * The backend sets `metadata.tamaraRejectionReason` and
 * `metadata.tamaraRejectionMessage` (`{ en, ar, … }`), same as Tabby. A nested
 * `metadata.tamara.{rejectionReason, rejectionMessage}` is also accepted.
 */
export function tamaraRejectionFrom(
  metadata: Record<string, unknown> | null | undefined,
): TamaraMessage | null {
  const flatReason =
    typeof metadata?.tamaraRejectionReason === "string"
      ? metadata.tamaraRejectionReason.trim()
      : "";
  if (flatReason) {
    return (
      readMessage(metadata?.tamaraRejectionMessage) ??
      tamaraMessageForReason(flatReason)
    );
  }
  const raw = metadata?.tamara;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const tamara = raw as Record<string, unknown>;
  const reason = typeof tamara.rejectionReason === "string" ? tamara.rejectionReason.trim() : "";
  if (!reason) return null;
  return readMessage(tamara.rejectionMessage) ?? tamaraMessageForReason(reason);
}

/** Pre-check response → message. Accepts `{ message: { en, ar, … } }` or the older `{ messageEn, messageAr }`. */
export function tamaraPrecheckMessage(res: {
  rejectionReason?: string | null;
  messageEn?: string | null;
  messageAr?: string | null;
  message?: Record<string, string | null | undefined> | null;
}): TamaraMessage {
  return (
    readMessage(res.message) ??
    readMessage({ en: res.messageEn, ar: res.messageAr }) ??
    tamaraMessageForReason(res.rejectionReason ?? null)
  );
}

/**
 * Tamara couldn't open a payment session (no redirect, not a rejection).
 * Backend `warnings` are never shown as-is, only read for the detail to fix.
 */
export function tamaraStartFailureMessage(
  warnings: readonly string[] | null | undefined,
  t: Translator = pageTranslator(),
): string {
  const text = (warnings ?? []).join(" ").toLowerCase();
  if (/phone/.test(text)) {
    return t("checkout.tamara.startPhone");
  }
  if (/e-?mail/.test(text)) {
    return t("checkout.tamara.startEmail");
  }
  if (/address|city|zip/.test(text)) {
    return t("checkout.tamara.startAddress");
  }
  return t("checkout.tamara.startUnavailable");
}

/** Pre-check needs a real email and phone; before that Tamara simply stays available. */
export function canPrecheckTamara(email: string, phone: string): boolean {
  const digits = phone.replace(/\D/g, "");
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) && digits.length >= 9;
}

/** Plain wording under the Tamara option when the widget can't be shown. */
export function tamaraFallbackText(total: number, currency: string, lang: TamaraLang): string {
  const each = toDecimalString(fromMinorUnits(Math.floor(toMinorUnits(total, currency) / 4), currency), currency);
  return lang === "ar"
    ? `قسّمها على 4 دفعات بقيمة ${each} ${currency} بدون فوائد مع تمارا.`
    : `Split into 4 interest-free payments of ${currency} ${each} with Tamara.`;
}
