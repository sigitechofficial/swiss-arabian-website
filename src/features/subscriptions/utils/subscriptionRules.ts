import { formatMoney, isDecimalAmount, parseMoney } from "@/lib/format/money";
import { KeyedError } from "@/lib/i18n/keyedError";
import { englishTranslator, type MessageKey, type MessageValues, type Translator } from "@/lib/i18n/messages";
import type {
  PlanProduct,
  PublicSubscriptionConsent,
  RegisterSubscriptionBody,
  SubscriptionAudience,
  SubscriptionQueueItem,
  SubscriptionQueueView,
  SubscriptionSelectionMode,
} from "../types/subscription.types";

export const CONSENT_REFRESH_CODES = new Set([
  "SUB_CONSENT_UNAVAILABLE",
  "SUB_CONSENT_STALE",
  "SUB_CONSENT_VERSION_INVALID",
]);

/** Message key: no published Surprise schedule for the chosen audience. */
export const SCHEDULE_UNAVAILABLE_MESSAGE: MessageKey = "subs.schedule.unavailable";

/**
 * A subscription rule the browser checks before calling the server (queue
 * size, audience…). Shown through the translator like any other failure.
 */
export class SubscriptionRuleError extends KeyedError {
  constructor(messageKey: MessageKey, values?: MessageValues) {
    super(messageKey, values);
    this.name = "SubscriptionRuleError";
  }
}

export function isSubscriptionAudience(value: unknown): value is SubscriptionAudience {
  return value === "MEN" || value === "WOMEN";
}

export function audienceLabel(audience: SubscriptionAudience | null | undefined, t: Translator = englishTranslator): string {
  if (audience === "MEN") return t("subs.audience.men");
  if (audience === "WOMEN") return t("subs.audience.women");
  return t("subs.audience.none");
}

/** Drop picks the audience-filtered product list no longer returns. */
export function retainAudienceSelections(
  selected: readonly string[],
  eligibleIds: readonly string[],
): { selected: string[]; removed: number } {
  const allowed = new Set(eligibleIds);
  const next = selected.filter((id) => allowed.has(id));
  return { selected: next, removed: selected.length - next.length };
}

export function audienceChangeNotice(removed: number, t: Translator = englishTranslator): string | null {
  if (removed < 1) return null;
  return t("subs.audienceRemoved", { count: removed });
}

/** Only an explicit published agreement can be shown or submitted. */
export function activeRegistrationConsent(
  value: PublicSubscriptionConsent | null | undefined,
): { version: string; text: string; textHash: string; textLanguage: string | null; publishedAt: string | null } | null {
  if (!value || value.available !== true) return null;
  if (typeof value.version !== "string" || value.version.trim() === "") return null;
  if (typeof value.text !== "string" || value.text.trim() === "") return null;
  // The hash binds the acceptance to this exact wording; a document without one cannot be accepted.
  if (typeof value.textHash !== "string" || value.textHash.trim() === "") return null;
  return {
    version: value.version,
    text: value.text,
    textHash: value.textHash,
    textLanguage: value.textLanguage ?? null,
    publishedAt: value.publishedAt,
  };
}

export function planFeeLabel(
  amount: string,
  currencyCode: string,
  intervalUnit: string,
  t: Translator = englishTranslator,
): string {
  const price = formatMoney(amount, currencyCode);
  return intervalUnit === "MONTH"
    ? t("subs.price.perMonth", { amount: price })
    : t("subs.price.perInterval", { amount: price, interval: intervalUnit.toLowerCase() });
}

export type SubscriptionPriceLines =
  | {
      available: true;
      subscription: string;
      shipping: string;
      total: string;
      totalAmount: string;
      /** The monthly total as one line ("AED 199.00 / month"): show the amount once, never split. */
      perMonth: string;
      /** What the total holds for delivery: "Shipping included" or "Includes AED 15.00 shipping". */
      shippingNote: string;
    }
  | { available: false; message: string };

/**
 * Display copy for a server price snapshot.
 * monthlyTotal is used as given. A missing total falls back only when shipping is included and zero.
 */
export function subscriptionPriceLines(
  input: {
    amount?: string | null;
    currencyCode?: string | null;
    shippingMode?: string | null;
    shippingAmount?: string | null;
    monthlyTotal?: string | null;
  },
  t: Translator = englishTranslator,
): SubscriptionPriceLines {
  const unavailable = { available: false as const, message: t("subs.price.unavailable") };
  const currency = input.currencyCode?.trim().toUpperCase() ?? "";
  const amount = input.amount?.trim() ?? "";
  if (!currency || !isDecimalAmount(amount, currency)) {
    return unavailable;
  }
  const mode = input.shippingMode === "EXTRA_FIXED" ? "EXTRA_FIXED" : input.shippingMode ?? "INCLUDED";
  const shippingAmount = input.shippingAmount?.trim() || "0";
  const serverTotal = input.monthlyTotal?.trim() ?? "";
  const includedZero =
    mode === "INCLUDED" && (input.shippingAmount == null || parseMoney(shippingAmount) === 0);
  if (mode !== "INCLUDED" && mode !== "EXTRA_FIXED") {
    return unavailable;
  }
  if (mode === "EXTRA_FIXED" && !isDecimalAmount(shippingAmount, currency)) {
    return unavailable;
  }
  if (isDecimalAmount(serverTotal, currency)) {
    return {
      available: true,
      subscription: t("subs.price.subscription", { amount: formatMoney(amount, currency) }),
      shipping:
        mode === "EXTRA_FIXED"
          ? t("subs.price.shipping", { amount: formatMoney(shippingAmount, currency) })
          : t("subs.price.shippingIncluded"),
      total: t("subs.price.total", { amount: formatMoney(serverTotal, currency) }),
      totalAmount: serverTotal,
      perMonth: t("subs.price.perMonth", { amount: formatMoney(serverTotal, currency) }),
      shippingNote:
        mode === "EXTRA_FIXED"
          ? t("subs.price.includesShipping", { amount: formatMoney(shippingAmount, currency) })
          : t("subs.price.shippingIncluded"),
    };
  }
  if (includedZero) {
    return {
      available: true,
      subscription: t("subs.price.subscription", { amount: formatMoney(amount, currency) }),
      shipping: t("subs.price.shippingIncluded"),
      total: t("subs.price.total", { amount: formatMoney(amount, currency) }),
      totalAmount: amount,
      perMonth: t("subs.price.perMonth", { amount: formatMoney(amount, currency) }),
      shippingNote: t("subs.price.shippingIncluded"),
    };
  }
  return unavailable;
}

/** Eligible products are exactly the API rows. Retail price is never a filter. */
export function selectableProducts<T extends { variantId: string; retailPrice?: number | null }>(
  items: T[],
): T[] {
  return items.filter((item) => Boolean(item.variantId));
}

export function searchPlanProducts(items: PlanProduct[], query: string): PlanProduct[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return items;
  return items.filter(
    (item) =>
      item.name.toLowerCase().includes(needle) || item.sku.toLowerCase().includes(needle),
  );
}

/**
 * Add a fragrance to a selection. `queueLimit` is the market's setting
 * (`/storefront/subscription-settings`), the same number the backend enforces.
 */
export function selectVariant(
  mode: SubscriptionSelectionMode,
  selected: string[],
  variantId: string,
  allowed: ReadonlySet<string>,
  queueLimit: number,
): string[] {
  if (!allowed.has(variantId)) {
    throw new SubscriptionRuleError("subs.rule.notOnPlan");
  }
  if (mode === "SURPRISE") return [];
  if (selected.includes(variantId)) return selected;
  if (selected.length >= queueLimit) {
    throw new SubscriptionRuleError("subs.detail.queueLimit", { limit: queueLimit });
  }
  return [...selected, variantId];
}

/** Remove a queue row; a locked row stays. */
export function removeVariant(selected: string[], variantId: string, lockedThroughCycle = 0): string[] {
  const index = selected.indexOf(variantId);
  if (index < 0 || queueRowLocked(index, lockedThroughCycle)) return selected;
  return selected.filter((_, position) => position !== index);
}

/**
 * Whether a queue row (0-based index; queue position = index + 1) is locked:
 * its month is charged, paid or skipped (`lockedThroughCycle` from
 * `GET :id/queue`), so it can no longer move or be removed.
 */
export function queueRowLocked(index: number, lockedThroughCycle: number): boolean {
  return index + 1 <= lockedThroughCycle;
}

/** Move a queue row one place; locked rows never move and nothing moves into them. */
export function moveVariant(
  selected: string[],
  index: number,
  direction: -1 | 1,
  lockedThroughCycle = 0,
): string[] {
  const next = index + direction;
  if (index < 0 || index >= selected.length || next < 0 || next >= selected.length) {
    return selected;
  }
  if (queueRowLocked(index, lockedThroughCycle) || queueRowLocked(next, lockedThroughCycle)) {
    return selected;
  }
  const copy = [...selected];
  const [item] = copy.splice(index, 1);
  copy.splice(next, 0, item!);
  return copy;
}

export function buildRegisterBody(input: {
  zoneCode: string;
  planCode: string;
  mode: SubscriptionSelectionMode;
  audience: SubscriptionAudience;
  variantIds: string[];
  customerAddressId: string;
  consentTextVersion: string;
  consentTextHash: string;
  /** The key-terms disclosure shown (decision 7); null when the market publishes none. */
  disclosureVersion?: string | null;
  disclosureTextHash?: string | null;
  /** D53: the plan version whose price the shopper is looking at. */
  planVersionNumber?: number | null;
  allowedVariantIds: readonly string[];
  /** The market's queue limit (settings `queueLimit`). */
  queueLimit: number;
  /** A subscription discount code the shopper applied (2026-12-01). */
  discountCode?: string | null;
}): RegisterSubscriptionBody {
  if (!isSubscriptionAudience(input.audience)) {
    throw new SubscriptionRuleError("subs.rule.chooseAudience");
  }
  const allowed = new Set(input.allowedVariantIds);
  const ordered = input.variantIds.filter((id, index) => input.variantIds.indexOf(id) === index);
  if (input.mode !== "SURPRISE" && ordered.some((id) => !allowed.has(id))) {
    throw new SubscriptionRuleError("subs.rule.notOnPlan");
  }
  if (input.mode === "QUEUE" && ordered.length < 1) {
    throw new SubscriptionRuleError("subs.rule.addOne");
  }
  if (input.mode === "QUEUE" && ordered.length > input.queueLimit) {
    throw new SubscriptionRuleError("subs.detail.queueLimit", { limit: input.queueLimit });
  }
  if (input.mode === "SURPRISE" && ordered.length > 0) {
    throw new SubscriptionRuleError("subs.rule.surpriseNoList");
  }
  const body: RegisterSubscriptionBody = {
    zoneCode: input.zoneCode,
    planCode: input.planCode,
    mode: input.mode,
    audience: input.audience,
    customerAddressId: input.customerAddressId,
    consentTextVersion: input.consentTextVersion,
    consentTextHash: input.consentTextHash,
  };
  if (input.disclosureVersion) {
    body.disclosureVersion = input.disclosureVersion;
    if (input.disclosureTextHash) body.disclosureTextHash = input.disclosureTextHash;
  }
  if (input.planVersionNumber != null) body.planVersionNumber = input.planVersionNumber;
  const discountCode = input.discountCode?.trim();
  if (discountCode) body.discountCode = discountCode;
  if (input.mode !== "SURPRISE") body.variantIds = ordered;
  return body;
}

export function registrationFingerprint(body: RegisterSubscriptionBody): string {
  return JSON.stringify({
    zoneCode: body.zoneCode,
    planCode: body.planCode,
    mode: body.mode,
    audience: body.audience,
    variantIds: body.variantIds ?? [],
    customerAddressId: body.customerAddressId,
    consentTextVersion: body.consentTextVersion,
    consentTextHash: body.consentTextHash,
    disclosureVersion: body.disclosureVersion ?? null,
    disclosureTextHash: body.disclosureTextHash ?? null,
    planVersionNumber: body.planVersionNumber ?? null,
    // Another code is another sign-up request: it gets its own idempotency key.
    discountCode: body.discountCode ?? null,
  });
}

type KeyStore = { getItem: (key: string) => string | null; setItem: (key: string, value: string) => void };

export function registrationIdempotencyKey(fingerprint: string, store: KeyStore): string {
  const storageKey = `sa-sub-idem:${fingerprint}`;
  const existing = store.getItem(storageKey);
  if (existing) return existing;
  const created = crypto.randomUUID();
  store.setItem(storageKey, created);
  return created;
}

export function replaceRegistrationIdempotencyKey(fingerprint: string, store: KeyStore): string {
  const created = crypto.randomUUID();
  store.setItem(`sa-sub-idem:${fingerprint}`, created);
  return created;
}

export function queueRows(
  queue: SubscriptionQueueItem[] | SubscriptionQueueView | null | undefined,
): SubscriptionQueueItem[] {
  if (!queue) return [];
  const items = Array.isArray(queue) ? queue : queue.items;
  return [...items].sort((a, b) => a.position - b.position);
}

export function statusLabel(status: string, t: Translator = englishTranslator): string {
  if (status === "PENDING_ACTIVATION") return t("subs.status.pending");
  if (status === "ACTIVE") return t("subs.status.active");
  if (status === "PAUSED") return t("subs.status.paused");
  if (status === "CANCELLED") return t("subs.status.cancelled");
  return status;
}

export function modeLabel(mode: SubscriptionSelectionMode, t: Translator = englishTranslator): string {
  if (mode === "QUEUE") return t("subs.mode.queue");
  return t("subs.mode.surprise");
}

/** English billing promises a pending registration must never show (checked in tests). */
const FORBIDDEN_COPY = [
  "payment successful",
  "order confirmed",
  "delivery confirmed",
  "next charge",
  "automatically renews",
  "active subscription",
];

export function registrationSuccessCopy(
  input: {
    planName: string;
    amount: string;
    currencyCode: string;
    shippingMode?: string | null;
    shippingAmount?: string | null;
    monthlyTotal?: string | null;
    mode: SubscriptionSelectionMode;
    fragranceNames: string[];
  },
  t: Translator = englishTranslator,
): string[] {
  const price = subscriptionPriceLines(input, t);
  const lines = [
    t("subs.registered.saved"),
    ...(price.available
      ? [t("subs.registered.plan", { plan: input.planName }), price.subscription, price.shipping, price.total]
      : [
          t("subs.registered.planFee", {
            plan: input.planName,
            fee: planFeeLabel(input.amount, input.currencyCode, "MONTH", t),
          }),
        ]),
    t("subs.registered.selection", { mode: modeLabel(input.mode, t) }),
    t("subs.registered.status"),
    t("subs.registered.noPayment"),
    t("subs.registered.noOrder"),
    t("subs.registered.notActive"),
  ];
  if (input.mode === "SURPRISE") {
    lines.push(t("subs.registered.noFragrance"));
  } else if (input.fragranceNames.length) {
    lines.push(
      t("subs.registered.fragrances", {
        names: input.fragranceNames.join(t("subs.registered.listSeparator")),
      }),
    );
  }
  return lines;
}

export function assertNoBillingCopy(text: string): void {
  const lower = text.toLowerCase();
  const hit = FORBIDDEN_COPY.find((phrase) => lower.includes(phrase));
  if (hit) throw new Error(`Unexpected billing copy: ${hit}`);
}
