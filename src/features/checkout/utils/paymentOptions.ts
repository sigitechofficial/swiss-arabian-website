import type { Translator } from "@/lib/i18n/messages";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import { providerTextIn } from "./providerText";
import type { TabbyPrescore } from "../hooks/useTabbyPrescore";
import type { TamaraPrecheck } from "../hooks/useTamaraPrecheck";
import type { PaymentMethodOption } from "../types/checkout";
import {
  isPaymobCardMethod,
  isPaymobWalletMethod,
  isStripePaymentMethod,
  paymentMethodNote,
} from "./methodLabels";
import {
  isTabbyPaymentMethod,
  tabbySnippetConfig,
  type TabbyLang,
  TABBY_METHOD_TITLE,
} from "./tabby";
import { isTamaraPaymentMethod, tamaraPublicKeyFrom } from "./tamara";
import { acceptedCardBrands, acceptedCardsLine } from "./acceptedCards";

/** Where the card / wallet form for an option opens inside checkout. */
export type PaymentSurface = "card" | "apple_pay" | "google_pay";

/** A card scheme code the row shows as a mark (D218: the method's own cards, `acceptedCards`). */
export type PayMark = string;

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
  /**
   * The wallets the row pays with, shown as their marks: one for a Stripe wallet row, both for
   * Apple Pay / Google Pay (Paymob), paid on Paymob's page (D195).
   */
  wallets?: ("apple" | "google")[];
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

/** Checkout's payment list: one untitled group (a shopper picks a way to pay, not a provider). */
export type PayGroup = { id: "all"; title: string | null; rows: PayRow[] };

/**
 * Checkout's payment rows: only the methods switched on for the market in the admin
 * (Market → Payments), one row per way to pay (Card, Apple Pay, Google Pay, then the others in the
 * order the backend sends them). When staff set an order in the admin (`position`), the rows follow
 * that order instead, whatever they are. Nothing is advertised that the market does not offer, and no
 * country decides the order.
 */
export function paymentGroups(
  methods: PaymentMethodOption[],
  tabbyPrescore: TabbyPrescore,
  tabbyLang: TabbyLang,
  tamaraPrecheck: TamaraPrecheck = { state: "idle" },
  t: Translator = pageTranslator(),
  /**
   * The wallets this device can use (useWalletAvailability). Apple Pay and Google Pay rows are
   * listed only when true (QA-57). Left out: both listed (tests, server-side previews).
   */
  wallets: { apple: boolean; google: boolean } = { apple: true, google: true },
): PayGroup[] {
  const stripe = methods.find((method) => isStripePaymentMethod(method));
  // Paymob's card method (its card form); its Apple Pay / Google Pay method is a row of its own.
  const paymob = methods.find((method) => isPaymobCardMethod(method));
  const used = new Set(
    [stripe?.zonePaymentMethodId, paymob?.zonePaymentMethodId].filter(Boolean),
  );
  const stripeGroup: { rows: PayRow[] } | null = stripe
    ? {
        rows: [
          // A wallet this device cannot use is not listed (QA-57).
          ...(wallets.apple ? [{
            key: "apple_pay@stripe",
            kind: "apple_pay",
            title: "Apple Pay",
            wallets: ["apple"],
            zoneId: stripe.zonePaymentMethodId,
            method: stripe,
            surface: "apple_pay",
            provider: "stripe",
          } satisfies PayRow] : []),
          ...(wallets.google ? [{
            key: "google_pay@stripe",
            kind: "google_pay",
            title: "Google Pay",
            wallets: ["google"],
            zoneId: stripe.zonePaymentMethodId,
            method: stripe,
            surface: "google_pay",
            provider: "stripe",
          } satisfies PayRow] : []),
          {
            key: "card@stripe",
            kind: "card",
            title: t("checkout.pay.card"),
            // D218: the cards this market's account takes, as set in the admin.
            sub: acceptedCardsLine(stripe, t("checkout.pay.cardSeparator")) || undefined,
            marks: acceptedCardBrands(stripe),
            zoneId: stripe.zonePaymentMethodId,
            method: stripe,
            surface: "card",
            provider: "stripe",
          },
        ],
      }
    : null;
  const paymobGroup: { rows: PayRow[] } | null = paymob
    ? {
        rows: [
          {
            key: "card@paymob",
            kind: "card",
            title: t("checkout.pay.card"),
            // D218: the cards this market's account takes, as set in the admin (QA-40: the row
            // must not say less than Paymob's own card field).
            sub: acceptedCardsLine(paymob, t("checkout.pay.cardSeparator")) || undefined,
            marks: acceptedCardBrands(paymob),
            zoneId: paymob.zonePaymentMethodId,
            method: paymob,
            surface: "card",
            provider: "paymob",
          },
        ],
      }
    : null;

  const providerRows = new Map<PaymentMethodOption, PayRow[]>();
  if (stripe && stripeGroup) providerRows.set(stripe, stripeGroup.rows);
  if (paymob && paymobGroup) providerRows.set(paymob, paymobGroup.rows);
  const otherRows = new Map<PaymentMethodOption, PayRow>();
  for (const method of methods.filter(
    (m) => !used.has(m.zonePaymentMethodId),
  )) {
    // Paymob's Apple Pay / Google Pay (paid on Paymob's page, D195): listed only when this device
    // can pay with one of them, like Stripe's wallets (QA-57).
    if (isPaymobWalletMethod(method) && !wallets.apple && !wallets.google) continue;
    otherRows.set(
      method,
      otherRow(method, tabbyPrescore, tabbyLang, tamaraPrecheck, t),
    );
  }
  const rowsOf = (method: PaymentMethodOption): PayRow[] =>
    providerRows.get(method) ??
    (otherRows.has(method) ? [otherRows.get(method)!] : []);

  // One row per way to pay (C90): when two providers offer the same one (Card, Apple Pay, Google
  // Pay), the market's default method takes it, then the market's order (admin Market → Payments).
  // The shopper never sees provider names; which provider runs it is the admin's choice.
  const priority = [
    ...methods.filter((m) => m.isDefault),
    ...methods.filter((m) => !m.isDefault),
  ];
  // A row that offers several ways (Paymob's "Apple Pay / Google Pay") takes all of its slots, or
  // none when a method ahead of it already offers one of them: a wallet is never listed twice.
  const taken = new Map<string, PayRow>();
  for (const method of priority) {
    for (const row of rowsOf(method)) {
      const slots = paySlots(row);
      if (slots.every((slot) => !taken.has(slot))) {
        for (const slot of slots) taken.set(slot, row);
      }
    }
  }
  const rows: PayRow[] = [];
  const listed = new Set<PayRow>();
  const listShared = (candidates: ReadonlySet<PayRow> | null) => {
    for (const slot of SHARED_SLOTS) {
      const row = taken.get(slot);
      if (!row || listed.has(row) || (candidates && !candidates.has(row))) continue;
      listed.add(row);
      rows.push(
        row.kind === "method" && paySlots(row)[0] === "card"
          ? { ...row, title: t("checkout.pay.card") }
          : row,
      );
    }
  };
  // An order set in the admin: each method's own rows at its place. Otherwise the shared ways first.
  const ordered = methods.some((method) => method.position != null);
  if (!ordered) listShared(null);
  for (const method of methods) {
    if (ordered) listShared(new Set(rowsOf(method)));
    for (const row of rowsOf(method)) {
      const slots = paySlots(row);
      if (!listed.has(row) && slots.every((slot) => taken.get(slot) === row)) {
        listed.add(row);
        rows.push(row);
      }
    }
  }
  return rows.length ? [{ id: "all", title: null, rows }] : [];
}

/** Ways to pay that more than one provider can offer; each shows once, first in the list unless an order is set. */
const SHARED_SLOTS = ["card", "apple_pay", "google_pay"];

function paySlots(row: PayRow): string[] {
  if (row.kind !== "method") return [row.kind];
  if (row.method && isPaymobWalletMethod(row.method)) return ["apple_pay", "google_pay"];
  const type = row.method?.methodType?.toUpperCase();
  if (type === "CARD") return ["card"];
  if (type === "APPLE_PAY") return ["apple_pay"];
  if (type === "GOOGLE_PAY") return ["google_pay"];
  return [row.key];
}

function otherRow(
  method: PaymentMethodOption,
  tabbyPrescore: TabbyPrescore,
  tabbyLang: TabbyLang,
  tamaraPrecheck: TamaraPrecheck,
  t: Translator,
): PayRow {
  const row: PayRow = {
    key: method.zonePaymentMethodId,
    kind: "method",
    title: method.displayName,
    sub: paymentMethodNote(method, t) || undefined,
    zoneId: method.zonePaymentMethodId,
    method,
  };
  // Apple Pay / Google Pay (Paymob): both wallets' marks, as on the shop's Paymob option (D195).
  if (isPaymobWalletMethod(method)) row.wallets = ["apple", "google"];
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
}

export function defaultRowKey(method: PaymentMethodOption): string {
  if (isStripePaymentMethod(method)) return "card@stripe";
  if (isPaymobCardMethod(method)) return "card@paymob";
  return method.zonePaymentMethodId;
}
