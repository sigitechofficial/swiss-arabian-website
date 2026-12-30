import { readOfferDestination, type OfferDestination } from "./offerDestination";
/** Promotion snapshot v1 — render as sent. Do not invent fields or client math. */

import { englishTranslator, type Translator } from "@/lib/i18n/messages";
import { roundMoney } from "@/lib/format/money";
import { pageTranslator } from "@/lib/i18n/pageTranslator";

export const KNOWN_PROMOTION_KINDS = ["COUPON", "AUTOMATIC", "FREE_SHIPPING"] as const;
export type KnownPromotionKind = (typeof KNOWN_PROMOTION_KINDS)[number];
export type PromotionAppliedKind = KnownPromotionKind | string;

/** Benefit shapes the backend may return. Unknown values stay renderable. */
export const KNOWN_DISCOUNT_TYPES = [
  "PERCENTAGE",
  "FIXED_AMOUNT",
  "FIXED_PRICE",
  "BUY_X_GET_Y",
  "FREE_SHIPPING",
] as const;
export type KnownDiscountType = (typeof KNOWN_DISCOUNT_TYPES)[number];

export type PromotionApplied = {
  kind: PromotionAppliedKind;
  code: string | null;
  /** The offer's name in the language the request asked for. */
  label: string | null;
  /** The offer's name in every language it has (`{ en, ar, … }`, QA-97); see `shopperLabel`. */
  labels?: Record<string, string> | null;
  discountType: KnownDiscountType | string | null;
  discountValue: string | null;
  level: string | null;
  amount: string;
  /**
   * Optional server display metadata (for example a later reward cap).
   * Informational only — never used to count units or choose rewards.
   */
  metadata?: Record<string, unknown> | null;
};

export type PromotionLineAllocation = {
  ref: string | null;
  sku: string | null;
  amount: string;
  /** QA-85: which offers gave this line how much (server numbers; they sum to `amount`). */
  parts?: Array<{ code: string; label: string; labels?: Record<string, string> | null; amount: string }>;
};

export type PromotionSnapshotContext = {
  brandCode: string | null;
  zoneCode: string | null;
  currencyCode: string | null;
  salesChannelCode: string | null;
};

export const QUALIFICATION_STATUSES = ["ELIGIBLE", "PENDING", "INELIGIBLE"] as const;
export type QualificationStatus = (typeof QUALIFICATION_STATUSES)[number];

export const PENDING_REASONS = ["PAYMENT_METHOD_REQUIRED", "SHIPPING_METHOD_REQUIRED"] as const;
export type PendingReason = (typeof PENDING_REASONS)[number];

/** P6 / P6.1 qualification. Unknown status and reason strings stay renderable. */
export type PromotionQualification = {
  status?: QualificationStatus | string;
  minOrderAmount?: string | null;
  remainingAmount?: string | null;
  qualifyingSubtotal?: string | null;
  minEligibleSubtotal?: string | null;
  minOrderQuantity?: number | null;
  minEligibleQuantity?: number | null;
  /** Contract C3 (optional): items still missing for an item-count offer, and what it gives. */
  remainingQuantity?: number | null;
  benefitLabel?: string | null;
  pendingReason?: PendingReason | string | null;
};

export type PromotionRejected = {
  code?: string | null;
  /** The server's error code for the row ("PROMOTION_CONFLICT" when another offer won). */
  errorCode?: string | null;
  reason?: string | null;
  message?: string | null;
  minOrderAmount?: string | null;
  remainingAmount?: string | null;
  /** Legacy explicit threshold. Structured qualification fields win. */
  thresholdAmount?: string | null;
  /** Contract C4 (optional): the offer used instead of this code, and what each saves on this bag. */
  winnerCode?: string | null;
  winnerLabel?: string | null;
  winnerSaving?: string | null;
  offerSaving?: string | null;
  /** True for a code the shopper typed; false for an automatic offer (QA-82). Older servers omit it. */
  fromCode?: boolean | null;
};

/** Optional near-miss metadata. Present fields are read; unknown keys are ignored. */
export type PromotionEligibilityHint = {
  reason?: string | null;
  thresholdAmount?: string | null;
  remainingAmount?: string | null;
  code?: string | null;
};

export type GiftCardTender = {
  usageId: string | null;
  maskedCode: string | null;
  amount: string;
  remainingBalance?: string | null;
  currencyCode?: string | null;
  status?: string | null;
};

export type GiftCardBalance = {
  maskedCode: string | null;
  remainingBalance: string;
  currencyCode: string | null;
  status: string | null;
  expiresAt: string | null;
};

export type PromotionSnapshotV1 = {
  v: 1 | number;
  computedAt: string | null;
  context: PromotionSnapshotContext;
  applied: PromotionApplied[];
  lineAllocations: PromotionLineAllocation[];
  totals: {
    discountTotal: string;
    shippingDiscount?: string;
    amountPayable?: string;
    /** amountPayable minus the exact amount left to pay (≤ 0): the market's payable rounding. */
    payableRounding?: string;
    /** Paid with loyalty points and gift cards: payments, not discounts. */
    loyaltyApplied?: string;
    giftCardApplied?: string;
    /** Paid from the shopper's store credit: a payment, not a discount. */
    storeCreditApplied?: string;
  };
  rejected: PromotionRejected[];
  /** Tender — not merchandise discount. */
  giftCards?: GiftCardTender[];
  /**
   * Awarded or choosable gifts. Display only.
   * Never folded into discount or subtotal.
   */
  gifts?: PromotionGiftAward[];
};

export type PromotionGiftLine = {
  sku: string;
  quantity: number;
  /** The gift's product name in the page's language, from the bag answer (else an older answer's name). */
  name: string | null;
  imageUrl: string | null;
  /** The gift's usual price in the market, from the bag answer; null when not sent. */
  price?: number | null;
  /** Its size as the product page shows it ("EDP - 75ML"); null when not sent. */
  sizeLabel?: string | null;
  tierId?: string | null;
};

/** Server gift award. Status notices are shown and are not treated as added lines. */
export type PromotionGiftAward = {
  type: string;
  promotionCode: string | null;
  /** A spend ladder's gift step: the code its choice is sent with. Each step has its own choice. */
  choiceCode?: string | null;
  status: string | null;
  message: string | null;
  giftItems: PromotionGiftLine[];
  choices: PromotionGiftLine[];
  /** Set when the quote asks the customer to pick, including after they have picked. */
  selectionMode?: "CUSTOMER_CHOICE" | "AUTO_FIRST_AVAILABLE" | null;
  /** UNAVAILABLE (earned, out of stock): the offer's gift SKUs, to name the gift in the notice. */
  unavailableSkus?: string[];
};

/** Server Set Bundle progress. Display only — the website does not count sets. */
/** What a bag line's bundle pill says, as facts (QA-122); the shopper's words come from these. */
export type SetBundleLineFact =
  | { kind: "BUNDLE_PART"; percentOff: string }
  | { kind: "BUNDLE_PART_SET_PRICE"; setPrice: { amount: string; currency: string } }
  | { kind: "BUNDLE_ITEM_PENDING"; stillNeeded: number };

export type SetBundleProgress = {
  completedSets?: number;
  percentOff?: string;
  repeat?: boolean;
  message?: string | null;
  lines?: Array<{
    ref?: string | null;
    sku?: string | null;
    /** English, for the team only. */
    label?: string | null;
    labelFact?: SetBundleLineFact | null;
  }>;
  /** Lines counted toward a set that still misses a slot. Not discounted yet. */
  pendingLines?: Array<{
    ref?: string | null;
    sku?: string | null;
    label?: string | null;
    labelFact?: SetBundleLineFact | null;
  }>;
  /** Where the set stands: which groups still miss pieces (names per language, QA-106). */
  progress?: {
    state?: string;
    missing?: Array<{
      slotId?: string;
      slotName?: string;
      slotNameTranslations?: Record<string, string>;
      remaining?: number;
    }>;
  } | null;
};

export type PromotionOffer = {
  code?: string | null;
  campaignCode?: string | null;
  title?: string | null;
  label?: string | null;
  /** The offer's benefit, as the server's quote states it ("FREE_SHIPPING", "PERCENTAGE", ...). */
  discountType?: KnownDiscountType | string | null;
  applied?: boolean;
  selected?: boolean;
  setBundle?: SetBundleProgress | null;
  rejected?: PromotionRejected | null;
  qualification?: PromotionQualification | null;
  /** Legacy explicit threshold. Structured qualification fields win. */
  thresholdAmount?: string | null;
  remainingAmount?: string | null;
  eligibility?: PromotionEligibilityHint | null;
};

export type ProgressRailLine = {
  campaignCode: string;
  mechanic: string;
  message: string;
  /**
   * Contract C3 (optional): a step counted in items, not money ("Buy 3 Get 15% Off", a gift with
   * 2+ items). The line's `mechanic` is then "QUANTITY"; the server words `message`, and the
   * website words it from these facts only when the server sent no sentence.
   */
  quantity?: ProgressQuantityStep;
  /** What the line unlocks (PERCENTAGE, FIXED_AMOUNT, FREE_GIFT, FREE_SHIPPING), for its icon. */
  rewardType?: string;
  /** Where the line leads (O4), from the server; absent from older servers. */
  destination?: OfferDestination;
};

/** Contract C3: one offer counted in items, as the server measured the bag. */
export type ProgressQuantityStep = {
  campaignId: string;
  campaignCode: string;
  remaining: number;
  required: number | null;
  current: number | null;
  /** In the shopper's language: "15% off", "Free gift". */
  benefit: string;
};

/** Server cart progress. The website prints these sentences and does not choose the next step. */
export type ProgressMark = {
  label: string;
  detail: string;
  state: "complete" | "current" | "next";
  tierId?: string;
  threshold?: string;
  rewardType?: string;
  amountRemaining?: string;
};

export type PromotionProgressRail = {
  primary: ProgressRailLine | null;
  primaryProgress: number | null;
  unlockedSummary: string | null;
  unlocked: ProgressRailLine[];
  secondary: ProgressRailLine[];
  marks: ProgressMark[];
  /** Contract C3: item-count steps, fewest missing items first (older servers: none). */
  quantitySteps?: ProgressQuantityStep[];
};

export type PromotionRecommendationProduct = {
  productId: string;
  sku: string;
  slug: string | null;
  title: string;
  image: string | null;
  price: string | null;
  /** Decimal string ("160.00"); the website draws it in the market's currency (QA-111). */
  amount?: string | null;
};

export type PromotionRecommendations = {
  heading: string | null;
  addLabel: string;
  products: PromotionRecommendationProduct[];
};

/**
 * Free delivery for the bag, decided by the server in one place (UAE-G449): a free-delivery offer
 * the quote applied, or the market's standard delivery method's own "free over" amount checked on
 * what the bag pays after discounts, the way checkout checks it. Every surface of both brands
 * renders this block; none works out a threshold itself.
 */
type BagFreeDeliveryCommon = {
  /** What earns it: a free-delivery offer, or the delivery method's own threshold. */
  source: "PROMOTION" | "METHOD_THRESHOLD" | null;
  campaignCode: string | null;
  /** The delivery method the threshold belongs to, named in the shopper's language. */
  method: { code: string; name: string } | null;
  currencyCode: string | null;
};

/**
 * The server's free-delivery decision (UAE-G449), one shape per state, as the server's contract
 * says: on its way, every amount and the progress are set; unlocked, the progress is 100 and the
 * amounts are set only for a method threshold (an offer has no goal to show); none, nothing is.
 * The website renders these numbers; it never fills a missing one in.
 */
export type BagFreeDelivery =
  | (BagFreeDeliveryCommon & {
      state: "IN_PROGRESS";
      threshold: number;
      spent: number;
      remaining: number;
      /** Whole percent of the threshold reached (0–100), the server's. */
      progressPercent: number;
    })
  | (BagFreeDeliveryCommon & {
      state: "UNLOCKED";
      threshold: number | null;
      spent: number | null;
      remaining: number | null;
      progressPercent: 100;
    })
  | (BagFreeDeliveryCommon & {
      state: "NONE";
      threshold: null;
      spent: null;
      remaining: null;
      progressPercent: null;
    });

export type ApplicablePromotions = {
  promotions: PromotionSnapshotV1;
  offers: PromotionOffer[];
  progress?: PromotionProgressRail | null;
  recommendations?: PromotionRecommendations | null;
  freeDelivery: BagFreeDelivery;
  /** UAE-G1075: free delivery and offer goals count different totals in this bag (a code). */
  basesDiffer?: boolean;
};

export const NO_FREE_DELIVERY: BagFreeDelivery = {
  state: "NONE",
  source: null,
  campaignCode: null,
  method: null,
  currencyCode: null,
  threshold: null,
  spent: null,
  remaining: null,
  progressPercent: null,
};

function amountOrNull(value: unknown): number | null {
  const text = typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";
  if (!text) return null;
  const amount = Number(text);
  return Number.isFinite(amount) ? amount : null;
}

/**
 * The server's free-delivery block. NONE (or no block: an older answer) is "nothing to show".
 * A block that breaks the server's contract (on its way without its amounts or progress) is not
 * drawn with made-up numbers: it is reported and shown as nothing.
 */
export function readBagFreeDelivery(value: unknown): BagFreeDelivery {
  const row = asRecord(value);
  if (!row || row.state === "NONE") return NO_FREE_DELIVERY;
  const source: BagFreeDelivery["source"] =
    row.source === "PROMOTION" || row.source === "METHOD_THRESHOLD" ? row.source : null;
  const method = asRecord(row.method);
  const methodCode = asString(method?.code)?.trim();
  const methodName = asString(method?.name)?.trim();
  const common = {
    source,
    campaignCode: asString(row.campaignCode)?.trim() || null,
    method: methodCode && methodName ? { code: methodCode, name: methodName } : null,
    currencyCode: asString(row.currencyCode)?.trim().toUpperCase() || null,
  };
  const threshold = amountOrNull(row.threshold);
  const spent = amountOrNull(row.spent);
  const remaining = amountOrNull(row.remaining);
  const progressPercent =
    typeof row.progressPercent === "number" && Number.isInteger(row.progressPercent) ? row.progressPercent : null;
  if (row.state === "UNLOCKED" && progressPercent === 100) {
    return { ...common, state: "UNLOCKED", threshold, spent, remaining, progressPercent: 100 };
  }
  if (
    row.state === "IN_PROGRESS" &&
    threshold != null &&
    threshold > 0 &&
    spent != null &&
    remaining != null &&
    progressPercent != null &&
    progressPercent >= 0 &&
    progressPercent <= 100
  ) {
    return { ...common, state: "IN_PROGRESS", threshold, spent, remaining, progressPercent };
  }
  console.error("Free-delivery block outside the server's contract; not shown", row);
  return NO_FREE_DELIVERY;
}

export function isKnownPromotionKind(kind: string | null | undefined): kind is KnownPromotionKind {
  return KNOWN_PROMOTION_KINDS.includes(kind as KnownPromotionKind);
}

export function visibleApplied(
  snapshot: PromotionSnapshotV1 | null | undefined,
): PromotionApplied[] {
  return (snapshot?.applied ?? []).filter((item) => isKnownPromotionKind(item.kind));
}

/** What the codes on the bag give, in the order they were added. A spend ladder's code may have two rows. */
export function appliedCoupons(snapshot: PromotionSnapshotV1 | null | undefined): PromotionApplied[] {
  return (snapshot?.applied ?? []).filter((item) => item.kind === "COUPON" && item.code);
}

/** The codes on the bag, each once. */
export function appliedCouponCodes(snapshot: PromotionSnapshotV1 | null | undefined): string[] {
  return [...new Set(appliedCoupons(snapshot).map((item) => item.code!.trim()))];
}

export function isFreeShippingBenefit(
  item: Pick<PromotionApplied, "kind" | "discountType"> | null | undefined,
): boolean {
  if (!item) return false;
  return item.kind === "FREE_SHIPPING" || item.discountType === "FREE_SHIPPING";
}

/** An offer whose benefit is free delivery, by the server's `discountType` (never by its words). */
export function isFreeShippingOffer(offer: Pick<PromotionOffer, "discountType">): boolean {
  return offer.discountType === "FREE_SHIPPING";
}

export function shippingDiscountAmount(
  snapshot: PromotionSnapshotV1 | null | undefined,
): number {
  const raw = snapshot?.totals?.shippingDiscount;
  if (raw != null && raw !== "") {
    const fromTotals = Number(raw);
    return Number.isFinite(fromTotals) && fromTotals > 0 ? fromTotals : 0;
  }
  const row = (snapshot?.applied ?? []).find((item) => isFreeShippingBenefit(item));
  const rowAmount = row ? Number(row.amount) : 0;
  return Number.isFinite(rowAmount) && rowAmount > 0 ? rowAmount : 0;
}

/**
 * What a free-delivery offer sent without an amount takes off. The fee is taken off once, however
 * many offers give free delivery: the first of them shows what the others' own amounts leave.
 */
function deliveryTakenOffBy(item: PromotionApplied, snapshot: PromotionSnapshotV1 | null | undefined): number {
  const rows = snapshot?.applied ?? [];
  const own = (row: PromotionApplied) => Math.max(Number(row.amount) || 0, 0);
  const first = rows.find((row) => isFreeShippingBenefit(row) && row.kind !== "COUPON" && !own(row));
  if (first && first.code !== item.code) return 0;
  const named = rows
    .filter((row) => row.level === "SHIPPING" || isFreeShippingBenefit(row))
    .reduce((sum, row) => sum + own(row), 0);
  return Math.max(roundMoney(shippingDiscountAmount(snapshot) - named, snapshot?.context?.currencyCode), 0);
}

export type AppliedPromotionView = {
  label: string;
  code: string | null;
  /** Positive server amount. Null means do not print a money figure (including 0). */
  amount: number | null;
  /** Non-money status, such as "Free shipping", when there is no merchandise amount (in the page's language). */
  status: string | null;
};

/** Label and server amount only. Does not interpret buy/get pools or caps. */
export function isFixedAmountBxgy(item: PromotionApplied): boolean {
  if (item.discountType !== "BUY_X_GET_Y") return false;
  const meta = item.metadata;
  if (!meta) return false;
  const raw = meta.rewardType ?? meta.rewardDiscountType;
  return typeof raw === "string" && raw.trim().toUpperCase() === "FIXED_AMOUNT";
}
/** One applied offer for display. `t` is the page's translator (fallback label and status words). */
export function appliedPromotionView(
  item: PromotionApplied,
  snapshot?: PromotionSnapshotV1 | null,
  t: Translator = englishTranslator,
): AppliedPromotionView {
  const shipping = isFreeShippingBenefit(item);
  const label =
    item.label?.trim() ||
    item.code?.trim() ||
    (shipping ? t("promotions.applied.freeShipping") : t("promotions.applied.offer"));
  const code = item.code?.trim() || null;

  if (shipping) {
    const rowAmount = Number(item.amount);
    if (item.kind === "COUPON") {
      if (Number.isFinite(rowAmount) && rowAmount > 0) {
        return { label, code, amount: rowAmount, status: null };
      }
      return { label, code, amount: null, status: t("promotions.applied.freeShipping") };
    }
    // A positive row amount is the post-clamp contribution. The shipping total
    // is only a stand-in when this applied row has no merchandise amount.
    if (Number.isFinite(rowAmount) && rowAmount > 0) {
      return { label, code, amount: rowAmount, status: null };
    }
    const quoted = deliveryTakenOffBy(item, snapshot);
    if (quoted > 0) return { label, code, amount: quoted, status: null };
    return { label, code, amount: null, status: t("promotions.applied.freeShipping") };
  }

  const amount = Number(item.amount);
  if (Number.isFinite(amount) && amount > 0) {
    return { label, code, amount, status: null };
  }
  return { label, code, amount: null, status: t("promotions.applied.status") };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function asString(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

export function parseGiftCardTender(raw: unknown): GiftCardTender | null {
  const row = asRecord(raw);
  if (!row) return null;
  const maskedCode = asString(row.maskedCode) ?? asString(row.masked_code);
  const usageId = asString(row.usageId) ?? asString(row.usage_id);
  // The store API names the tendered amount `applied` (GiftCardSnapshotRow).
  const amount =
    asString(row.applied) ??
    asString(row.amount) ??
    asString(row.appliedAmount) ??
    asString(row.giftCardApplied) ??
    "0";
  if (!maskedCode && !usageId && Number(amount) <= 0) return null;
  return {
    usageId,
    maskedCode,
    amount,
    remainingBalance: asString(row.remainingBalance) ?? asString(row.remaining_balance),
    currencyCode: asString(row.currencyCode) ?? asString(row.currency_code),
    status: asString(row.status),
  };
}

export function visibleGiftCards(
  snapshot: PromotionSnapshotV1 | null | undefined,
  extra?: unknown,
): GiftCardTender[] {
  const fromSnapshot = Array.isArray(snapshot?.giftCards) ? snapshot.giftCards : [];
  const fromExtra = Array.isArray(extra) ? extra : [];
  const rows = fromSnapshot.length ? fromSnapshot : fromExtra;
  return rows
    .map((item) => parseGiftCardTender(item))
    .filter((item): item is GiftCardTender => Boolean(item));
}

/**
 * The free gifts the bag holds, per offer (chosen SKUs and quantities). A gift chosen on checkout
 * changes no line, discount or tender, so without this the checkout kept its old order lines
 * until a reload (2026-12-20).
 */
export function giftSelectionSignature(snapshot: PromotionSnapshotV1 | null | undefined): string {
  return (snapshot?.gifts ?? [])
    .map(
      (award) =>
        `${award.promotionCode ?? ""}:${(award.giftItems ?? [])
          .map((gift) => `${gift.sku}*${gift.quantity ?? 1}`)
          .sort()
          .join(",")}`,
    )
    .sort()
    .join("|");
}

export function giftCardSignature(
  snapshot: PromotionSnapshotV1 | null | undefined,
  extra?: unknown,
): string {
  return visibleGiftCards(snapshot, extra)
    .map((card) => `${card.usageId ?? card.maskedCode ?? ""}:${card.amount}`)
    .join("|");
}

/**
 * Server payable when sent. Never subtract gift-card tender on the client.
 * Explicit checkout or cart payable values win over a promotion snapshot.
 */
/** What store credit pays of this quote; 0 when it is not used. */
export function storeCreditAppliedFrom(snapshot: PromotionSnapshotV1 | null | undefined): number {
  const amount = Number(snapshot?.totals?.storeCreditApplied ?? 0);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

export function amountPayableFrom(
  snapshot: PromotionSnapshotV1 | null | undefined,
  extras: Array<string | null | undefined> = [],
): number | null {
  const candidates = [...extras, snapshot?.totals?.amountPayable];
  for (const value of candidates) {
    if (value == null || value === "") continue;
    const amount = Number(value);
    if (Number.isFinite(amount) && amount >= 0) return amount;
  }
  return null;
}

/**
 * The payable rounding the server applied (a negative amount: KWD 10.125 is paid as 10.120 →
 * −0.005), or null when there is none. Read from the server, never computed on the client
 * (docs/payments/THREE_DECIMAL_PAYABLE_ROUNDING.md in the backend).
 */
export function payableRoundingFrom(
  snapshot: PromotionSnapshotV1 | null | undefined,
  extras: Array<string | null | undefined> = [],
): number | null {
  const candidates = [...extras, snapshot?.totals?.payableRounding];
  for (const value of candidates) {
    if (value == null || value === "") continue;
    const amount = Number(value);
    if (Number.isFinite(amount)) return amount < 0 ? amount : null;
  }
  return null;
}

/** Checkout quote first. A cart snapshot is only used before a checkout session exists. */
export function checkoutQuoteSnapshot(
  session:
    | {
        promotionSnapshot?: PromotionSnapshotV1 | null;
        promotions?: PromotionSnapshotV1 | null;
      }
    | null
    | undefined,
  cartSnapshot: PromotionSnapshotV1 | null | undefined,
): PromotionSnapshotV1 | null {
  return session?.promotionSnapshot ?? session?.promotions ?? cartSnapshot ?? null;
}

function emptySnapshot(): PromotionSnapshotV1 {
  return {
    v: 1,
    computedAt: null,
    context: {
      brandCode: null,
      zoneCode: null,
      currencyCode: null,
      salesChannelCode: null,
    },
    applied: [],
    lineAllocations: [],
    totals: { discountTotal: "0" },
    rejected: [],
  };
}

/**
 * Keeps unknown additive keys. Missing lists become empty so a new optional
 * field cannot break the cart quote.
 */
export function readPromotionSnapshot(raw: unknown): PromotionSnapshotV1 | null {
  const row = asRecord(raw);
  if (!row) return null;
  const totals = asRecord(row.totals) ?? {};
  const context = asRecord(row.context) ?? {};
  const base = emptySnapshot();
  return {
    ...base,
    ...(row as Partial<PromotionSnapshotV1>),
    v: typeof row.v === "number" ? row.v : 1,
    computedAt: asString(row.computedAt),
    context: {
      ...base.context,
      ...context,
      brandCode: asString(context.brandCode),
      zoneCode: asString(context.zoneCode),
      currencyCode: asString(context.currencyCode),
      salesChannelCode: asString(context.salesChannelCode),
    },
    applied: Array.isArray(row.applied) ? (row.applied as PromotionApplied[]) : [],
    lineAllocations: Array.isArray(row.lineAllocations)
      ? (row.lineAllocations as PromotionLineAllocation[])
      : [],
    totals: {
      ...totals,
      discountTotal: asString(totals.discountTotal) ?? "0",
      shippingDiscount: asString(totals.shippingDiscount) ?? undefined,
      amountPayable: asString(totals.amountPayable) ?? undefined,
      payableRounding: asString(totals.payableRounding) ?? undefined,
    },
    rejected: Array.isArray(row.rejected) ? (row.rejected as PromotionRejected[]) : [],
    gifts: readGiftAwards(row),
  };
}

function readGiftLine(raw: unknown): PromotionGiftLine | null {
  const row = asRecord(raw);
  if (!row) return null;
  const sku = asString(row.sku);
  if (!sku) return null;
  const quantityRaw = row.quantity;
  const quantity =
    typeof quantityRaw === "number"
      ? quantityRaw
      : typeof quantityRaw === "string"
        ? Number(quantityRaw)
        : 1;
  return {
    sku,
    quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
    name: asString(row.title) ?? asString(row.name) ?? asString(row.productName),
    imageUrl: asString(row.imageUrl) ?? asString(row.image),
    price: positiveAmount(row.price),
    sizeLabel: asString(row.sizeLabel),
    tierId: asString(row.tierId),
  };
}

function readGiftLines(raw: unknown): PromotionGiftLine[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const line = readGiftLine(item);
    return line ? [line] : [];
  });
}

export function isGiftApplied(item: unknown): boolean {
  const applied = asRecord(item);
  if (!applied) return false;
  const type = `${applied.type ?? ""} ${applied.kind ?? ""} ${applied.discountType ?? ""}`.toUpperCase();
  const mode = String(applied.giftSelectionMode ?? "").toUpperCase();
  return type.includes("GIFT_WITH_PURCHASE") || type.includes("CUSTOMER_CHOICE") || mode === "CUSTOMER_CHOICE";
}

function normalizeGiftAward(item: unknown): PromotionGiftAward | null {
  const award = asRecord(item);
  if (!award) return null;
  const meta = asRecord(award.metadata) ?? {};
  const declared = String(award.type ?? award.kind ?? award.discountType ?? meta.type ?? "").toUpperCase();
  const modeRaw = String(
    award.giftSelectionMode ?? award.selectionMode ?? meta.giftSelectionMode ?? "",
  ).toUpperCase();
  const customerChoice = declared.includes("CUSTOMER_CHOICE") || modeRaw === "CUSTOMER_CHOICE";
  const giftItems = readGiftLines(award.giftItems ?? meta.giftItems);
  const quotedOptions = award.giftOptions ?? meta.giftOptions;
  const choices = Array.isArray(quotedOptions)
    ? readGiftLines(quotedOptions)
    : readGiftLines(award.choices ?? award.availableGifts ?? meta.choices ?? meta.availableGifts);
  if (!declared && !customerChoice && giftItems.length === 0 && choices.length === 0) return null;
  const awaiting = customerChoice && giftItems.length === 0 && choices.length > 0;
  return {
    type: awaiting ? "CUSTOMER_CHOICE" : declared || "GIFT_WITH_PURCHASE",
    promotionCode: asString(award.promotionCode) ?? asString(award.code) ?? asString(meta.promotionCode),
    ...(asString(award.choiceCode) ? { choiceCode: asString(award.choiceCode) } : {}),
    status: asString(award.status) ?? asString(meta.status),
    message: asString(award.message) ?? asString(meta.message),
    giftItems,
    choices,
    selectionMode: customerChoice
      ? "CUSTOMER_CHOICE"
      : modeRaw === "AUTO_FIRST_AVAILABLE"
        ? "AUTO_FIRST_AVAILABLE"
        : null,
    // The bag's snapshot is read again from its own `gifts`: which gift is sold out stays known.
    ...(Array.isArray(award.unavailableSkus)
      ? { unavailableSkus: award.unavailableSkus.filter((sku): sku is string => typeof sku === "string") }
      : {}),
  };
}

/** Gifts from `gifts`, or from an applied gift row when the snapshot has not been parsed yet. */
function asRecords(value: unknown): Record<string, unknown>[] {
  return (Array.isArray(value) ? value : []).flatMap((item: unknown) => {
    const record = asRecord(item);
    return record ? [record] : [];
  });
}

/**
 * A spend ladder can ask for a gift on more than one step (`giftChoices`): each step is an award of
 * its own, so the shopper chooses and changes each gift. The gifts the ladder adds by itself stay one.
 */
function perGiftStep(item: unknown): unknown[] {
  const applied = asRecord(item);
  const steps = asRecords(applied?.giftChoices);
  if (!applied || steps.length === 0) return [item];
  const { giftChoices: _steps, ...row } = applied;
  const gifts = asRecords(row.giftItems);
  const own = gifts.filter((gift) => !steps.some((step) => step.tierId === gift.tierId));
  return [
    ...(own.length > 0 ? [{ ...row, giftItems: own }] : []),
    ...steps.map((step) => ({
      ...row,
      choiceCode: step.code,
      giftSelectionMode: "CUSTOMER_CHOICE",
      giftOptions: step.giftOptions,
      giftItems: gifts.filter((gift) => gift.tierId === step.tierId),
    })),
  ];
}

export function readGiftAwards(raw: unknown): PromotionGiftAward[] {
  const row = asRecord(raw);
  if (!row) return [];
  const source = Array.isArray(row.gifts)
    ? row.gifts
    : Array.isArray(row.applied)
      ? row.applied.filter(isGiftApplied).flatMap(perGiftStep)
      : [];
  const awards = source.flatMap((item) => {
    const award = normalizeGiftAward(item);
    return award ? [award] : [];
  });
  // A free-gift offer the bag earned whose gift is out of stock (reason GIFT_UNAVAILABLE): not
  // applied (nothing is given), but the shopper is told, instead of the gift vanishing silently.
  // The shop's own words: the row's `message` is a code on some answers.
  const given = new Set(awards.map((award) => award.promotionCode).filter(Boolean));
  const unavailable = (Array.isArray(row.rejected) ? row.rejected : []).flatMap((item) => {
    const rejected = asRecord(item);
    if (!rejected || String(rejected.reason ?? "").toUpperCase() !== "GIFT_UNAVAILABLE") return [];
    const code = asString(rejected.code) ?? null;
    if (code && given.has(code)) return [];
    const award: PromotionGiftAward = {
      type: "GIFT_WITH_PURCHASE",
      promotionCode: code,
      status: "UNAVAILABLE",
      message: null,
      giftItems: [],
      choices: [],
      selectionMode: null,
      unavailableSkus: Array.isArray(rejected.giftSkus)
        ? rejected.giftSkus.filter((sku): sku is string => typeof sku === "string" && sku.trim() !== "")
        : [],
    };
    return [award];
  });
  return [...awards, ...unavailable];
}

export function readApplicablePromotions(raw: unknown): ApplicablePromotions {
  const data = asRecord(raw) ?? {};
  const offers = Array.isArray(data.offers)
    ? data.offers.flatMap((item) => {
        const offer = asRecord(item);
        return offer ? [offer as PromotionOffer] : [];
      })
    : [];
  return {
    promotions: readPromotionSnapshot(data.promotions) ?? emptySnapshot(),
    offers,
    progress: readProgressRail(data.progress),
    recommendations: readRecommendations(data.recommendations),
    freeDelivery: readBagFreeDelivery(data.freeDelivery),
    basesDiffer: data.basesDiffer === true,
  };
}

function readRecommendations(value: unknown): PromotionRecommendations | null {
  const row = asRecord(value);
  if (!row) return null;
  const products = Array.isArray(row.products) ? row.products.flatMap((item) => {
    const product = asRecord(item);
    const sku = asString(product?.sku)?.trim();
    const title = asString(product?.title)?.trim();
    const productId = asString(product?.productId)?.trim();
    if (!product || !sku || !title || !productId) return [];
    return [{
      productId,
      sku,
      slug: asString(product.slug),
      title,
      image: asString(product.image),
      price: asString(product.price),
      // QA-111: the card draws its price from the amount (pricedItem); without it the card had none.
      amount: asString(product.amount),
    }];
  }) : [];
  return {
    heading: asString(row.heading),
    addLabel: asString(row.addLabel) ?? "",
    products,
  };
}

function wholeNumber(value: unknown): number | null {
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  return Number.isFinite(number) && number >= 0 ? Math.floor(number) : null;
}

/** Contract C3: an item-count step's facts (`{ kind: "QUANTITY", remainingQuantity, … }`), when complete. */
function readQuantityStep(value: unknown): ProgressQuantityStep | undefined {
  const row = asRecord(value);
  if (!row || asString(row.kind)?.toUpperCase() !== "QUANTITY") return undefined;
  const remaining = wholeNumber(row.remainingQuantity);
  const benefit = asString(row.benefitLabel)?.trim();
  if (!remaining || !benefit) return undefined;
  return {
    campaignId: asString(row.campaignId) ?? "",
    campaignCode: asString(row.campaignCode) ?? "",
    remaining,
    required: wholeNumber(row.requiredQuantity),
    current: wholeNumber(row.currentQuantity),
    benefit,
  };
}

function readProgressLine(value: unknown, t: Translator): ProgressRailLine | null {
  const row = asRecord(value);
  if (!row) return null;
  // A QUANTITY line carries its step in `quantity` (C3 final); the step itself is also accepted.
  const quantity = readQuantityStep(row.quantity) ?? readQuantityStep(row);
  // "Add 2 more items to get 15% off." (gaps 3, 31): the server's sentence, else written here
  // from its numbers.
  const message =
    asString(row.message)?.trim() ||
    (quantity ? t("promotions.qualify.addItemsFor", { count: quantity.remaining, benefit: quantity.benefit }) : "");
  if (!message) return null;
  return {
    campaignCode: asString(row.campaignCode) || quantity?.campaignCode || quantity?.campaignId || asString(row.campaignId) || "",
    mechanic: asString(row.mechanic) ?? (quantity ? "QUANTITY" : ""),
    message,
    ...(quantity ? { quantity } : {}),
    ...(asString(row.rewardType) ? { rewardType: asString(row.rewardType)!.toUpperCase() } : {}),
    ...(readOfferDestination(row.destination) ? { destination: readOfferDestination(row.destination)! } : {}),
  };
}

function readProgressRail(value: unknown, t: Translator = pageTranslator()): PromotionProgressRail | null {
  const row = asRecord(value);
  if (!row) return null;
  const readLine = (item: unknown) => readProgressLine(item, t);
  const primary = readLine(row.primary);
  const progress = typeof row.primaryProgress === 'number' ? row.primaryProgress : Number.NaN;
  return {
    primary,
    primaryProgress: primary && Number.isFinite(progress) ? progress : null,
    unlockedSummary: asString(row.unlockedSummary),
    unlocked: Array.isArray(row.unlocked) ? row.unlocked.flatMap((item) => {
      const line = readLine(item);
      return line ? [line] : [];
    }) : [],
    secondary: Array.isArray(row.secondary) ? row.secondary.flatMap((item) => {
      const line = readLine(item);
      return line ? [line] : [];
    }) : [],
    marks: Array.isArray(row.marks) ? row.marks.flatMap((item) => {
      const mark = asRecord(item);
      const label = asString(mark?.label)?.trim();
      const detail = asString(mark?.detail)?.trim() ?? "";
      const state = asString(mark?.state);
      if (!mark || !label || (state !== "complete" && state !== "current" && state !== "next")) return [];
      return [{
        label,
        detail,
        state,
        tierId: asString(mark.tierId) ?? undefined,
        threshold: asString(mark.threshold) ?? undefined,
        rewardType: asString(mark.rewardType) ?? undefined,
        amountRemaining: asString(mark.amountRemaining) ?? undefined,
      }];
    }) : [],
    quantitySteps: Array.isArray(row.quantitySteps)
      ? row.quantitySteps.flatMap((item) => {
          const step = readQuantityStep(item);
          return step ? [step] : [];
        })
      : [],
  };
}

/** A price sent as a number or a decimal string; null when missing or not above zero. */
function positiveAmount(value: unknown): number | null {
  const amount = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}
