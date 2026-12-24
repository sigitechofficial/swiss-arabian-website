import type { StoreSchema } from "@/lib/api/storeApi";

/*
 * The customer's subscription answers (`/storefront/subscriptions/me`, `/{id}`, `/{id}/checkout`)
 * are read from the backend's published types (second verification J7): when the backend changes
 * a field, `npm run openapi:generate` updates these and the compiler shows every reader.
 */
export type SubscriptionSelectionMode = StoreSchema<"StorefrontSubscriptionSelectionMode">;
export type SubscriptionAudience = StoreSchema<"StorefrontSubscriptionAudience">;
export type SubscriptionStatus = StoreSchema<"StorefrontSubscriptionStatus">;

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

/** One subscription as the customer's list shows it (`/storefront/subscriptions/me` items). */
export type SubscriptionSummary = StoreSchema<"StorefrontMySubscriptionDto">;

/** A subscription discount code's terms: off the plan price of the first `boxCount` boxes. */
export type SubscriptionDiscountTerms = StoreSchema<"StorefrontSubscriptionDiscountDto">;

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
  name?: string | null;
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
  /** The agreement year the list is for (year 2 = months 13 to 24). */
  planYear?: { number: number; firstCycle: number; lastCycle: number };
  /** Items at the start of the list that are boxes already sent; 0 from year 2 on, when the list
   * holds only the picks still to come. */
  lockedItems?: number;
};

export type ProvisionalPreview = StoreSchema<"StorefrontSubscriptionProvisionalPreviewDto">;

export type SurpriseScheduleSnapshot = StoreSchema<"StorefrontSubscriptionSurpriseScheduleDto">;

/** One month of the agreement: what it held, its money and its box order's state (V23). */
export type SubscriptionBillingCycleView = StoreSchema<"StorefrontSubscriptionCycleDto">;

/** What the shopper may do now. The website shows each control from its flag only. */
export type SubscriptionManagementActions = StoreSchema<"StorefrontSubscriptionActionsDto">;

/** N5: the customer's own actions and their limits, on the subscription's own clock. */
export type SubscriptionSelfService = StoreSchema<"StorefrontSubscriptionSelfServiceDto">;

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

export type SubscriptionPaymentMethod = StoreSchema<"StorefrontSubscriptionPaymentMethodDto">;

export type PaymentRecoveryStatus = StoreSchema<"StorefrontSubscriptionRecoveryStatus">;

/** Codes only: the website words each status itself (no server prose). */
export type SubscriptionPaymentRecovery = StoreSchema<"StorefrontSubscriptionPaymentRecoveryDto">;

export type PaymentFailureReason = StoreSchema<"StorefrontSubscriptionFailureReason">;

export type RenewalHeldReason = StoreSchema<"StorefrontSubscriptionRenewalHeldReason">;

export type SubscriptionRenewal = StoreSchema<"StorefrontSubscriptionRenewalDto">;

/** D15: a box still to come, as the renewal engine will meet it. */
export type SubscriptionUpcomingMonth = StoreSchema<"StorefrontSubscriptionUpcomingMonthDto">;

/** One subscription on the account page (`/storefront/subscriptions/{id}`). */
export type SubscriptionDetail = StoreSchema<"StorefrontSubscriptionAgreementDto">;

/** A QA test clock: every date shown for the subscription is on this clock, not real time. */
export type SubscriptionTestClock = StoreSchema<"StorefrontSubscriptionTestClockDto">;

/** `GET /storefront/subscriptions/me` with the customer's clock. */
export type MySubscriptionsView = StoreSchema<"StorefrontMySubscriptionsDto">;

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
