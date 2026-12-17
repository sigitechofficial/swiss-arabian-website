import type { CustomerOrderState } from "@/features/orders/utils/orderStatus";
/** REPLENISHMENT was removed 2026-11-29 (not offered). */
export type SubscriptionSelectionMode = "QUEUE" | "SURPRISE";

export type SubscriptionAudience = "MEN" | "WOMEN";

export type SubscriptionStatus = "PENDING_ACTIVATION" | "ACTIVE" | "PAUSED" | "CANCELLED";

/** Public plan card. Prices come from the published plan response. */
export type PublicSubscriptionPlan = {
  planCode: string;
  name: string;
  description: string | null;
  amount: string;
  shippingMode?: "INCLUDED" | "EXTRA_FIXED";
  shippingAmount?: string;
  monthlyTotal?: string;
  currencyCode: string;
  intervalUnit: string;
  intervalCount: number;
  versionNumber: number;
  publishedAt: string;
  imageUrl?: string | null;
  /** What each box holds, in the plan's words (null: the plan says nothing about it). */
  boxContents?: string | null;
  /** The plan's highlights, one per item, in the page language. */
  highlights?: string[];
  /** What this market's customers may do themselves (subscription settings). */
  selfService?: { pause: boolean; skip: boolean; moveDate: boolean; cancel: boolean };
  /** Audiences with a published Surprise year on this plan: Surprise is offered only for these (sign-up refuses the others). */
  surpriseAudiences: SubscriptionAudience[];
};

export type PlanProduct = {
  variantId: string;
  productId: string;
  sku: string;
  name: string;
  imageUrl?: string | null;
  /** The catalogue's fragrance families (P1 picker filter). */
  families?: Array<{ code: string; name: string }>;
  /** When the product joined the catalogue (the picker's "Newest"). */
  addedAt?: string | null;
};

export type SubscriptionSummary = {
  id: string;
  planId: string;
  planCode: string;
  planVersionId: string;
  versionNumber: number;
  amount: string;
  shippingMode?: "INCLUDED" | "EXTRA_FIXED";
  shippingAmount?: string;
  monthlyTotal?: string;
  currencyCode: string;
  intervalUnit: string;
  intervalCount: number;
  selectionMode: SubscriptionSelectionMode;
  audience?: SubscriptionAudience | null;
  status: SubscriptionStatus;
  billingEnabled: boolean;
  nextBillingAt: string | null;
  /** The next charge to show: while paused, the first billing day after the pause (null when open-ended). */
  nextChargeAt?: string | null;
  /** When it was cancelled or expired (null while open). */
  cancelledAt?: string | null;
  registeredAt: string;
  planStatus: string;
  /** The plan name the customer subscribed to (its version). */
  planName?: string | null;
  imageUrl?: string | null;
  /** The subscription discount code given at sign-up (2026-12-01); null when none. */
  discount?: SubscriptionDiscountTerms | null;
  /** The next payment: its amount (after any discount still running) and which box it pays. */
  nextCharge?: { amount: string; discountAmount: string; boxNumber: number } | null;
};

/** A subscription discount code's terms: off the plan price of the first `boxCount` boxes. */
export type SubscriptionDiscountTerms = {
  code: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: string;
  maxDiscountAmount?: string | null;
  boxCount: number;
  /** Discounted boxes still to be paid. */
  boxesLeft: number;
};

/** What a subscription discount code gives on a plan (nothing is reserved until sign-up). */
export type SubscriptionDiscountPreview = {
  code: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: string;
  boxCount: number;
  currencyCode: string;
  /** Taken off each discounted box's plan price. */
  boxDiscount: string;
  discountedPlanAmount: string;
};

export type SubscriptionQueueItem = {
  variantId: string;
  productId?: string;
  sku: string;
  name?: string;
  position: number;
  quantity: number;
  available?: boolean;
  imageUrl?: string | null;
};

export type SubscriptionQueueView = {
  selectionMode: SubscriptionSelectionMode;
  provisional: boolean;
  allocated: boolean;
  items: SubscriptionQueueItem[];
  /** Queue positions up to and including this month are charged, paid or skipped and cannot change. */
  lockedThroughCycle: number;
};

export type ProvisionalPreview = {
  provisional: boolean;
  allocated: boolean;
  source?: "SCHEDULE" | "PROVISIONAL_POOL";
  variant: {
    variantId: string;
    productId: string;
    sku: string;
    name: string | null;
  } | null;
};

export type SurpriseScheduleSnapshot = {
  scheduleVersionId: string;
  versionNumber: number;
  audience: SubscriptionAudience | null;
  pinned: boolean;
  allocated: false;
  provisional: true;
  repeatsAfterMonth12: false;
  months: Array<{
    position: number;
    variantId: string;
    productId: string;
    sku: string;
    name?: string | null;
    imageUrl?: string | null;
  }>;
};

export type SubscriptionBillingCycleView = {
  cycleNumber: number;
  status: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  dueAt?: string | null;
  planAmount?: string;
  shippingAmount?: string;
  totalAmount?: string;
  currencyCode?: string;
  variantId?: string | null;
  sku?: string | null;
  /** The name of what this month held (the catalogue's; U127: also a fragrance from the wider pool). */
  name?: string | null;
  /** The photo of what this month held (from the backend; a fallback may not be in the year). */
  imageUrl?: string | null;
  /** The free gift this paid box carried (null: none). Upcoming months never carry one. */
  gift?: { sku: string; name: string; reason?: string | null } | null;
  orderId?: string | null;
  orderNumber?: string | null;
  /**
   * Where the box's order is for its customer, from the server's shared rule (verification V23):
   * the tracker reads its step, never the old order status.
   */
  customerState?: CustomerOrderState | null;
  shipmentStatus?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
};

/** What the shopper may do now. The website shows each control from its flag only. */
export type SubscriptionManagementActions = {
  canPause: boolean;
  canResume: boolean;
  canSkip: boolean;
  canCancel: boolean;
  /** Send later boxes to another saved address (absent from an older backend: not offered). */
  canChangeAddress?: boolean;
  canReplacePaymentMethod: boolean;
  canEditQueue: boolean;
  canChangeMode: boolean;
  canRetryPayment: boolean;
  canAuthenticatePayment: boolean;
  canContinueCheckout: boolean;
  /**
   * N5: what the customer may do themselves in this market (subscription settings). Absent from an
   * older backend: pause and skip then work as before (next month, open-ended pause).
   */
  selfService?: SubscriptionSelfService | null;
};

/** N5: the customer's own actions and their limits; an action that is off shows "contact us". */
export type SubscriptionSelfService = {
  /**
   * `options`: when each pause length would end, worked out by the backend on the subscription's
   * own clock (a test clock's time in QA). The website never uses the browser's clock for these.
   */
  pause: { allowed: boolean; maxMonths: number; options?: { months: number; until: string }[] };
  /** The months that can be skipped now, with the date each would have been charged. */
  skip: { allowed: boolean; months: { cycleNumber: number; chargeAt: string }[] };
  /** Day offsets the next charge may move by now (both 0 when it cannot move). */
  moveDate: { allowed: boolean; minDays: number; maxDays: number };
};

/** N3: why the customer cancels (optional; the shopper may also write their own words). */
export const SUBSCRIPTION_CANCEL_REASONS = [
  "TOO_EXPENSIVE",
  "TOO_MANY",
  "NOT_USING",
  "DID_NOT_LIKE_SCENTS",
  "MOVING",
  "OTHER",
] as const;
export type SubscriptionCancelReason = (typeof SUBSCRIPTION_CANCEL_REASONS)[number];

export type SubscriptionPaymentMethod = {
  brand: string | null;
  last4: string | null;
  expiryMonth: number | null;
  expiryYear: number | null;
  status: string;
  /** D201: the wallet the card was saved through (APPLE_PAY…); null for a card typed in. */
  wallet?: string | null;
  /** D201: the card as every page names it, per language: "Apple Pay · Visa •••• 4242". */
  labels?: Readonly<Record<string, string>> | null;
  /** The expiry month is over (on the agreement's clock): the card can no longer be charged. */
  expired?: boolean;
};

export type PaymentRecoveryStatus =
  | "NONE"
  | "FAILED"
  | "ACTION_REQUIRED"
  | "PROCESSING"
  | "RECONCILIATION_REQUIRED"
  | "ORDER_RECOVERY"
  | "RETRY_SCHEDULED";

/** Codes only: the website words each status itself (no server prose). */
export type SubscriptionPaymentRecovery = {
  cycleNumber: number | null;
  status: PaymentRecoveryStatus;
  retryEligible: boolean;
  customerActionRequired: boolean;
  retriesRemaining: number | null;
  nextAutomaticRetryAt: string | null;
  /** Why the month's last attempt failed (FAILED / RETRY_SCHEDULED), as a code. */
  failureReason?: PaymentFailureReason | null;
};

export type PaymentFailureReason = "CARD_EXPIRED" | "CARD_DECLINED" | "INSUFFICIENT_FUNDS" | "CARD_UNAVAILABLE" | "OTHER";

export type RenewalHeldReason =
  | "CARD_UNUSABLE"
  | "PRICE_SNAPSHOT_INVALID"
  | "NO_ELIGIBLE_FRAGRANCE"
  | "PAYMENT_ACTION_REQUIRED"
  | "RETRIES_EXHAUSTED"
  | "PAYMENT_PROVIDER_UNAVAILABLE"
  /** D49: month 1 paid without a reusable card. */
  | "NO_SAVED_CARD";

export type SubscriptionRenewal = {
  state: "SCHEDULED" | "RETRYING" | "HELD" | "NONE";
  heldReason: string | null;
  nextAttemptAt: string | null;
};

export type SubscriptionEvent = {
  id: string;
  eventType: string;
  fromStatus: string | null;
  toStatus: string | null;
  /** Free text the actor typed: shown as text, never looked up as a key. */
  reason: string | null;
  createdAt: string;
};

/** D15: a box still to come, as the renewal engine will meet it (backend `upcomingMonths`). */
export type SubscriptionUpcomingMonth = {
  status: "UPCOMING" | "SKIPPED" | "PAUSED";
  cycleNumber: number | null;
  date: string;
  /** The box's own photo from the backend (pool picks included). */
  fragrance: { variantId: string; productId: string; sku: string; name: string | null; imageUrl?: string | null } | null;
};

export type SubscriptionDetail = SubscriptionSummary & {
  billable: boolean;
  queue: SubscriptionQueueItem[] | SubscriptionQueueView;
  consent: { consentTextVersion: string; acceptedAt: string } | null;
  customerAddressId?: string;
  surpriseSchedule?: SurpriseScheduleSnapshot | null;
  provisionalPreview?: ProvisionalPreview | null;
  billingCycles?: SubscriptionBillingCycleView[];
  /** D15: the coming boxes (dates, fragrance, paused or skipped), from the backend. */
  upcomingMonths?: SubscriptionUpcomingMonth[];
  /**
   * F74: the agreement year the account shows (year 2 = months 13–24): the year of the next box,
   * or of the last month recorded when none is to come.
   */
  planYear?: { number: number; firstCycle: number; lastCycle: number };
  pausedAt?: string | null;
  pauseReason?: string | null;
  /** N5: when a customer pause ends by itself (null = open-ended). */
  pauseUntil?: string | null;
  resumedAt?: string | null;
  renewalChargePending?: boolean;
  paymentMethod?: SubscriptionPaymentMethod | null;
  paymentRecovery?: SubscriptionPaymentRecovery | null;
  renewal?: SubscriptionRenewal | null;
  actions: SubscriptionManagementActions;
  events?: SubscriptionEvent[];
  /** "Now" for this subscription on the server (its test clock in QA): date rules use this. */
  clockNow?: string | null;
  /** QA test clocks only (never in production): the clock this subscription runs on. */
  testClock?: SubscriptionTestClock | null;
};

/** A QA test clock: every date shown for the subscription is on this clock, not real time. */
export type SubscriptionTestClock = {
  id: string;
  name: string;
  /** The clock's time (ISO). */
  at: string;
};

/** `GET /storefront/subscriptions/me` with the customer's clock. */
export type MySubscriptionsView = {
  items: SubscriptionSummary[];
  clockNow?: string | null;
  testClock?: SubscriptionTestClock | null;
};

/** `GET /storefront/subscription-settings`: the effective settings of the market this address serves. */
export type StorefrontSubscriptionSettings = {
  /** New sign-ups (plans, consent, register, checkout). Existing subscribers keep managing when off. */
  enabled: boolean;
  /** The programme name in the request language, or null: the neutral "Subscription" wording. */
  programName: string | null;
  termMonths: number;
  queueLimit: number;
  /**
   * How the market's subscription payment provider takes payment, known before a sign-up exists:
   * `CARD_FORM`, or `NONE` (confirmed on the server, e.g. test payment). Null while none is set.
   */
  customerPaymentStep?: "CARD_FORM" | "REDIRECT" | "NONE" | null;
};

/**
 * REGISTRATION and CARD_MANDATE are accepted (ticked). The rest are notices (decision 7): legal
 * wording shown or sent, never accepted; nothing shows when the market has not published one.
 */
/** GET …/payment-method/agreement: the text a replacement card is authorised under. */
export type PaymentMethodAgreement = {
  source: "ACCEPTED" | "IN_FORCE";
  version: string;
  text: string;
  textLanguage: string;
  textHash: string;
  acceptedAt: string | null;
};

export type SubscriptionConsentKind =
  | "REGISTRATION"
  | "CARD_MANDATE"
  | "DISCLOSURE"
  | "RENEWAL_REMINDER"
  | "TERM_RENEWAL"
  | "CANCELLATION";

export type PublicSubscriptionConsent = {
  available: boolean;
  version: string | null;
  text: string | null;
  /** Language of `text` (the shopper's language when the document has it, else English). */
  textLanguage?: string | null;
  /** sha256 of `text` exactly as filled for this market: sent back when the shopper accepts it. */
  textHash?: string | null;
  /** BRAND: the brand's text; MARKET: the market's own. */
  source?: "BRAND" | "MARKET" | null;
  publishedAt: string | null;
};

export type RegisterSubscriptionBody = {
  zoneCode: string;
  planCode: string;
  mode: SubscriptionSelectionMode;
  audience: SubscriptionAudience;
  variantIds?: string[];
  customerAddressId: string;
  consentTextVersion: string;
  /** Hash of the agreement exactly as shown (`textHash`). */
  consentTextHash: string;
  /** The key-terms disclosure version shown before sign-up; omitted when the market has none. */
  disclosureVersion?: string;
  disclosureTextHash?: string;
  /** D53: the plan version whose price was shown; a newer one is refused (SUB_PLAN_PRICE_CHANGED). */
  planVersionNumber?: number;
  /** A subscription discount code (2026-12-01); refused with SUB_DISCOUNT_* when it can't be used. */
  discountCode?: string;
};

/** A saved address the subscription can deliver to (the customer's, in the market's country). */
export type SubscriptionDeliveryAddress = {
  id: string;
  fullName: string | null;
  line1: string;
  line2: string | null;
  city: string | null;
  province: string | null;
  countryCode: string | null;
  phone: string | null;
  isDefault: boolean;
};

export type SubscriptionDeliveryAddresses = {
  currentAddressId: string | null;
  items: SubscriptionDeliveryAddress[];
};

/** A subscriber benefit (backend SubscriberBenefit). */
export type SubscriberBenefitKey = "FREE_DELIVERY" | "FREE_SAMPLES" | "BIRTHDAY_COUPON" | "EARLY_ACCESS";

/** ACTIVE = a subscriber (benefits apply); PAUSED and CANCELLED give no benefits. */
export type SubscriberState = "ACTIVE" | "PAUSED" | "CANCELLED" | "NONE";

/** A launch open to the subscriber before its public date (ISO times). */
export type EarlyAccessLaunch = {
  launchId: string;
  publicAt: string;
  earlyAccessFrom: string;
};

/** `GET /storefront/subscriber-benefits/me`: the shopper's status in this market and its benefits. */
export type SubscriberBenefitsView = {
  zoneCode: string;
  subscriber: {
    isSubscriber: boolean;
    status: SubscriberState;
    plans: Array<{ id: string; code: string }>;
    /** ISO time; set only while a subscriber. */
    since: string | null;
  };
  /** Benefits switched on in this market, with their customer-facing terms. */
  benefits: Array<{ benefit: SubscriberBenefitKey; terms: Record<string, unknown> }>;
  /** Set while the birthday coupon is on in this market. */
  birthday?: {
    /** False: the shopper is asked to add a date of birth to get the coupon. */
    dateOfBirthSet: boolean;
    /** The shopper's own code while it can still be used ("2027-01-31" = last day). */
    coupon: { code: string; endsOn: string } | null;
  } | null;
};
