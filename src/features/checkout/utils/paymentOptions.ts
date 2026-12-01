import type { Translator } from "@/lib/i18n/messages";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import { providerTextIn } from "./providerText";
import type { TabbyPrescore } from "../hooks/useTabbyPrescore";
import type { TamaraPrecheck } from "../hooks/useTamaraPrecheck";
import type { PaymentMethodOption } from "../types/checkout";
import { isStripePaymentMethod, paymentMethodNote } from "./methodLabels";
import { isTabbyPaymentMethod, tabbySnippetConfig, type TabbyLang, TABBY_METHOD_TITLE } from "./tabby";
import { isTamaraPaymentMethod, tamaraPublicKeyFrom } from "./tamara";

/** Where the card / wallet form for an option opens inside checkout. */
export type PaymentSurface = "card" | "apple_pay" | "google_pay";

export type PayMark = "visa" | "mc" | "amex";

/**
 * One payment choice as the shopper sees it. Stripe and Paymob each expand into
 * their surfaces (wallets, card); every other zone method is one row.
 * `kind` lets each brand word the row itself; `title`/`sub` are Swiss Arabian's wording.
 */
export type PayRow = {
  key: string;
  kind: "apple_pay" | "google_pay" | "card" | "method";
  title: string;
  sub?: string;
  marks?: PayMark[];
  wallet?: "apple" | "google";
  badge?: string;
  disabled?: boolean;
  zoneId?: string;
  /** The zone payment method behind the row (absent for "coming soon" rows). */
  method?: PaymentMethodOption;
  surface?: PaymentSurface;
  provider?: "stripe" | "paymob";
  /** Tabby row: snippet settings from the backend (`false` when they are missing). */
  tabby?: ReturnType<typeof tabbySnippetConfig> | false;
  /** Tabby row: pre-scoring state for this shopper. */
  tabbyState?: TabbyPrescore["state"];
  /** Tabby's own rejection message, in the page's language. */
  tabbyMessage?: string;
  /** Tamara row: public key for Tamara's widget from the backend (`""` when none is set). */
  tamara?: string;
  /** Tamara row: pre-check state for this shopper. */
  tamaraState?: TamaraPrecheck["state"];
  /** Tamara's own rejection message, in the page's language. */
  tamaraMessage?: string;
};

export type PayGroup = { id: "stripe" | "paymob" | "other"; title: string | null; rows: PayRow[] };

/**
 * Checkout's payment rows: only the methods switched on for the market in the admin
 * (Market → Payments), in the order the backend sends them. Nothing is advertised that the
 * market does not offer, and no country decides the order.
 */
export function paymentGroups(
  methods: PaymentMethodOption[],
  tabbyPrescore: TabbyPrescore,
  tabbyLang: TabbyLang,
  tamaraPrecheck: TamaraPrecheck = { state: "idle" },
  t: Translator = pageTranslator(),
): PayGroup[] {
  const stripe = methods.find((method) => isStripePaymentMethod(method));
  const paymob = methods.find((method) => method.providerCode?.toLowerCase() === "paymob");
  const used = new Set([stripe?.zonePaymentMethodId, paymob?.zonePaymentMethodId].filter(Boolean));
  const groups: PayGroup[] = [];

  const stripeGroup: PayGroup | null = stripe
    ? {
        id: "stripe",
        title: "Stripe",
        rows: [
          {
            key: "apple_pay@stripe",
            kind: "apple_pay",
            title: "Apple Pay",
            wallet: "apple",
            zoneId: stripe.zonePaymentMethodId,
            method: stripe,
            surface: "apple_pay",
            provider: "stripe",
          },
          {
            key: "google_pay@stripe",
            kind: "google_pay",
            title: "Google Pay",
            wallet: "google",
            zoneId: stripe.zonePaymentMethodId,
            method: stripe,
            surface: "google_pay",
            provider: "stripe",
          },
          {
            key: "card@stripe",
            kind: "card",
            title: t("checkout.pay.card"),
            sub: "Visa, Mastercard, Amex",
            marks: ["visa", "mc", "amex"],
            zoneId: stripe.zonePaymentMethodId,
            method: stripe,
            surface: "card",
            provider: "stripe",
          },
        ],
      }
    : null;
  const paymobGroup: PayGroup | null = paymob
    ? {
        id: "paymob",
        title: "Paymob",
        rows: [
          {
            key: "card@paymob",
            kind: "card",
            title: t("checkout.pay.card"),
            sub: "Visa, Mastercard",
            marks: ["visa", "mc"],
            zoneId: paymob.zonePaymentMethodId,
            method: paymob,
            surface: "card",
            provider: "paymob",
          },
        ],
      }
    : null;

  // The two card providers in the market's own order (the order its methods are listed in).
  const providerGroups = [
    { group: stripeGroup, at: stripe ? methods.indexOf(stripe) : -1 },
    { group: paymobGroup, at: paymob ? methods.indexOf(paymob) : -1 },
  ].sort((a, b) => a.at - b.at);
  for (const { group } of providerGroups) {
    if (group) groups.push(group);
  }

  const others = methods.filter((method) => !used.has(method.zonePaymentMethodId));
  if (others.length) {
    groups.push({
      id: "other",
      title: t("checkout.pay.other"),
      rows: others.map((method) => {
        const row: PayRow = {
          key: method.zonePaymentMethodId,
          kind: "method",
          title: method.displayName,
          sub: paymentMethodNote(method, t) || undefined,
          zoneId: method.zonePaymentMethodId,
          method,
        };
        if (isTamaraPaymentMethod(method)) {
          // Tamara: its mark, and its own wording when it can't offer this order.
          row.tamara = tamaraPublicKeyFrom(method);
          row.tamaraState = tamaraPrecheck.state;
          if (tamaraPrecheck.state === "rejected") {
            row.disabled = true;
            row.sub = providerTextIn(tamaraPrecheck.message, tabbyLang);
            row.tamaraMessage = providerTextIn(tamaraPrecheck.message, tabbyLang);
          } else if (tamaraPrecheck.state === "checking") {
            row.sub = t("checkout.pay.checkingEligibility");
          }
          return row;
        }
        if (!isTabbyPaymentMethod(method)) return row;
        // Tabby: their official logo and approved name in the shopper's language,
        // and their own wording when they can't approve this shopper.
        row.tabby = tabbySnippetConfig(method) ?? false;
        row.title = TABBY_METHOD_TITLE[tabbyLang];
        row.tabbyState = tabbyPrescore.state;
        if (tabbyPrescore.state === "rejected") {
          row.disabled = true;
          row.sub = providerTextIn(tabbyPrescore.message, tabbyLang);
          row.tabbyMessage = providerTextIn(tabbyPrescore.message, tabbyLang);
        } else if (tabbyPrescore.state === "checking") {
          row.sub = t("checkout.pay.checkingEligibility");
        }
        return row;
      }),
    });
  }

  return groups;
}

export function defaultRowKey(method: PaymentMethodOption): string {
  if (isStripePaymentMethod(method)) return "card@stripe";
  if (method.providerCode?.toLowerCase() === "paymob") return "card@paymob";
  return method.zonePaymentMethodId;
}
