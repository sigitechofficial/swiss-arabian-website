/** Checkout + orders API types — mirrors `/storefront/checkout` and `/storefront/orders`. */
import type { PickupPointView } from "./pickupPoint";
import type { StoreSchema } from "@/lib/api/storeApi";
import type { PaidWithSummary } from "@/features/orders/utils/paidWithText";

import type { CustomerOrderState } from "@/features/orders/utils/orderStatus";
import type { PromotionSnapshotV1 } from "@/features/promotions/types/promotions";
import type { StorefrontTaxDisplay } from "@/features/cart/types/cart";

// ─── Checkout session ────────────────────────────────────────────────────────

export interface CheckoutContextSummary {
  zoneId: string | null;
  zoneCode: string;
  legalEntityCode: string;
  salesChannelId: string | null;
  salesChannelCode: string | null;
  countryCode: string | null;
  currencyCode: string;
  languageCode: string | null;
  /** Market VAT display for the policy this checkout was priced with. */
  taxDisplay?: StorefrontTaxDisplay | null;
}

export interface CheckoutItemSummary {
  cartItemId: string | null;
  sku: string | null;
  productId: string | null;
  variantId: string | null;
  quantity: string | null;
  unitPriceEstimate: string | null;
  lineSubtotalEstimate: string | null;
}

export interface CheckoutPriceSnapshot {
  id: string;
  sku: string | null;
  quantity: string | null;
  unitPrice: string | null;
  lineTotal: string | null;
  currencyCode: string | null;
  calculatedAt: string | null;
}

export interface CheckoutInventorySnapshot {
  id: string;
  sku: string | null;
  requestedQty: string | null;
  availableQty: string | null;
  isAvailable: boolean;
  checkedAt: string | null;
}

/**
 * The payment or delivery method an order was placed with. `displayName` is
 * in the order's language; `displayNames` has every language (`{ en, ar, … }`),
 * read with `nameInLanguage` for the page's language.
 */
export interface OrderMethodSummary {
  /** Set on payment methods. */
  providerCode?: string | null;
  /** Set on delivery methods. */
  partnerCode?: string | null;
  methodCode: string | null;
  displayName?: string | null;
  displayNames?: Readonly<Record<string, string>> | null;
  /** Where the order is collected (delivery methods with points); null or absent: it goes to the address. */
  pickupPoint?: PickupPointView | null;
}

export interface SelectedPaymentMethod {
  paymentMethodId: string | null;
  zonePaymentMethodId: string | null;
  providerCode: string | null;
  methodCode: string | null;
}

export interface SelectedDeliveryMethod {
  deliveryMethodId: string | null;
  zoneDeliveryMethodId: string | null;
  partnerCode: string | null;
  methodCode: string | null;
  estimatedFee: string | null;
  /** The method's own fee before free delivery; null or absent (older server): not known. */
  listFee?: string | null;
  /** The shopper collects from a point and must choose one; absent: older server. */
  needsPickupPoint?: boolean;
  pickupPoint?: PickupPointView | null;
}

export interface CheckoutValidationIssue {
  id?: string;
  issueType: string;
  /** "ERROR" | "WARNING" | "INFO" */
  severity: string | null;
  code: string | null;
  message: string;
  sku: string | null;
  fieldPath: string | null;
}

/**
 * How a checkout question is answered: one line of text, a date `YYYY-MM-DD`, one option, a tick,
 * or a country from the full list (the answer is its ISO code, e.g. "IN").
 */
export type CheckoutQuestionType = "SELECT" | "TEXT" | "DATE" | "CHECKBOX" | "COUNTRY";

export interface CheckoutQuestionOption {
  /** Stored answer. */
  value: string;
  /** In the shopper's language (the backend picks it). */
  label: string;
  /**
   * COUNTRY: other words that find it in the search (the code, nationality words, short forms
   * such as "UAE" or "UK", common misspellings, the name in other scripts). UAE-G671.
   */
  keywords?: string[];
  /** COUNTRY: in the suggested group at the top (the market's country, then the admin's list). */
  pinned?: boolean;
}

/** A question the market asks at checkout (admin: Checkout questions). */
export interface CheckoutQuestion {
  /** Stable id, e.g. "nationality"; the answers are keyed by it. */
  key: string;
  type: CheckoutQuestionType;
  /** In the shopper's language (the backend picks it). */
  label: string;
  /** Optional hint, in the shopper's language. */
  help: string | null;
  required: boolean;
  /** SELECT and COUNTRY, in display order (COUNTRY: every country, named in the shopper's language). */
  options?: CheckoutQuestionOption[];
}

/** Answers by question key; an empty string is no answer. CHECKBOX answers are "true" / "false". */
export type CheckoutAnswers = Record<string, string>;

/** Whether checkout asks for a field: not at all, if the shopper likes, or always. */
export type CheckoutFieldRule = "HIDDEN" | "OPTIONAL" | "REQUIRED";

/** What this market asks for (admin: Settings → Checkout). The backend refuses an order without a required one. */
export interface CheckoutFields {
  email: "REQUIRED" | "OPTIONAL";
  company: CheckoutFieldRule;
  addressLine2: CheckoutFieldRule;
  /** AUTOMATIC: required where the market delivers to several countries, else optional. */
  postalCode: "AUTOMATIC" | "OPTIONAL" | "REQUIRED";
}

export type CheckoutMarketingChannel = "EMAIL" | "SMS" | "WHATSAPP";

export interface CheckoutMarketingBox {
  channel: CheckoutMarketingChannel;
  text: string;
  /** The server keeps a tick from an earlier try to order. Never used to tick the box. */
  kept?: boolean;
}

/** The marketing boxes to show, worded by the backend in the shopper's language. Never ticked beforehand. */
export interface CheckoutMarketing {
  language: string;
  wordingVersion: string;
  boxes: CheckoutMarketingBox[];
}

export interface CheckoutTotalsEstimate {
  subtotal: string;
  discount: string;
  shipping: string;
  tax: string;
  total: string;
  amountPayable?: string | null;
  /** The market's payable rounding (≤ 0): amountPayable minus the exact amount left to pay. */
  payableRounding?: string | null;
}

/** One address as the shopper typed it at checkout (as the platform keeps it). */
export type CheckoutSavedAddressFields = {
  fullName?: string;
  phone?: string;
  email?: string;
  company?: string;
  address1?: string;
  address2?: string;
  city?: string;
  province?: string;
  postalCode?: string;
  countryCode?: string;
};

/** The address last given at checkout for this bag; `billing` null = bill to the delivery address. */
export type CheckoutSavedAddress = {
  shipping: CheckoutSavedAddressFields;
  billing: CheckoutSavedAddressFields | null;
};

/** Cash on delivery is offered in this market, but not for this bag because of these products. */
export interface CheckoutCodBlock {
  code: string;
  products: { productId: string; name: string | null }[];
}

/** Lowest and highest order (null: no limit) and this bag on the same measure: goods after discounts, without delivery. */
export interface CheckoutOrderLimits {
  min: string | null;
  max: string | null;
  amount: string;
}

export interface CheckoutSessionResponse {
  checkoutSessionId: string;
  /**
   * The address last given at checkout for this bag (this session or an earlier one: a
   * declined card, a released order, a reminder email). Filled into untouched fields.
   */
  savedAddress?: CheckoutSavedAddress | null;
  /** Live sessions come back as `VALID`; `COMPLETED` / `CANCELLED` / `EXPIRED` are terminal. */
  status: string;
  context: CheckoutContextSummary;
  cartId: string;
  items: CheckoutItemSummary[];
  priceSnapshots: CheckoutPriceSnapshot[];
  inventorySnapshots: CheckoutInventorySnapshot[];
  selectedPaymentMethod: SelectedPaymentMethod | null;
  selectedDeliveryMethod: SelectedDeliveryMethod | null;
  validationIssues: CheckoutValidationIssue[];
  totalsEstimate: CheckoutTotalsEstimate;
  currency: string;
  expiresAt: string | null;
  validation: {
    isValid: boolean;
    status: string;
  };
  metadata?: Record<string, unknown> | null;
  /** Live checkout quote. The cart snapshot must not replace this after a requote. */
  promotions?: PromotionSnapshotV1 | null;
  /** Same v1 shape as cart `promotions` after snapshot rebuild. */
  promotionSnapshot?: PromotionSnapshotV1 | null;
  giftCards?: unknown;
  /** The shopper's store credit for this bag; null or absent when there is none to use. */
  storeCredit?: CheckoutStoreCredit | null;
  /** The market keeps a guest's email and phone before the order is placed; absent from an older backend. */
  keepsContact?: boolean;
  /** The products that keep COD from this bag; null (or absent from an older backend) when none does. */
  codBlock?: CheckoutCodBlock | null;
  /** The market's rules that hide a payment method; null (or absent from an older backend) while it has none. */
  paymentRules?: CheckoutPaymentRules | null;
  /** Customer-safe staff purchase DTO. Absent for a normal customer. */
  staffPurchase?: unknown;
  /** @deprecated Prefer `staffPurchase`. Legacy Backend envelope. */
  employeeCheckout?: unknown;
  /** Questions this market asks at checkout; empty (or absent from an older backend) when it asks none. */
  questions?: CheckoutQuestion[];
  /** Answers saved on the session so far. */
  answers?: CheckoutAnswers;
  /** The amounts this market takes and what the bag comes to; absent from an older backend: any amount. */
  orderLimits?: CheckoutOrderLimits | null;
  /** Which fields are asked for; absent from an older backend: the checkout as it always was. */
  fields?: CheckoutFields;
  /** The marketing boxes; absent or empty: none. */
  marketing?: CheckoutMarketing;
}

// ─── Available methods ───────────────────────────────────────────────────────

/** What the admin's "When to hide a method" does to this checkout. */
export interface CheckoutPaymentRules {
  /** `methodCode`s a rule takes away now; the payment list leaves them out. */
  hidden: string[];
  /** A rule looks at the region or city: the answer may change with the address. */
  dependsOnPlace: boolean;
}

export interface PaymentMethodOption {
  zonePaymentMethodId: string;
  paymentMethodId: string;
  providerCode: string;
  methodCode: string;
  methodType?: string;
  displayName: string;
  isDefault: boolean;
  /** Its place in the order set in the admin; null (or absent) while the market uses the usual order. */
  position?: number | null;
  /** `true` when checkout should continue to a payment step (Paymob, and any hosted gateway). */
  requiresRedirect?: boolean;
  isEnabled?: boolean;
  isTestMode?: boolean | null;
  /**
   * D218: the cards a card method takes in this market, as scheme codes (VISA, MASTERCARD, AMEX,
   * JAYWAN, MADA, OMANNET, …) in the order to show them; set in the admin. Read through
   * `utils/acceptedCards`.
   */
  acceptedCardBrands?: string[];
  /**
   * UAE-G1230: the same cards with their names from the backend's card catalogue. Missing from a
   * backend deployed before it: `utils/acceptedCards` then shows each code's tidy label.
   */
  acceptedCards?: { code: string; name: string }[];
  metadata?: Record<string, unknown> | null;
}

export interface DeliveryMethodOption {
  zoneDeliveryMethodId: string;
  deliveryMethodId: string;
  partnerCode: string;
  methodCode: string;
  displayName: string;
  isDefault: boolean;
  /** Decimal string; `null` means free / not yet priced. */
  estimatedFee: string | null;
  /** The shopper collects from a point and must choose one; absent: older server. */
  needsPickupPoint?: boolean;
  metadata?: {
    estimatedMinDays?: number | null;
    estimatedMaxDays?: number | null;
    /** The day the order leaves, when closed days hold it back (the days above already count it). */
    leavesOn?: string | null;
    [key: string]: unknown;
  } | null;
}

/** Free-form JSON the address endpoint stores as-is. Shipping and billing share it. */
export interface CheckoutAddressSnapshot {
  fullName: string;
  company?: string;
  address1: string;
  address2?: string;
  city: string;
  province?: string;
  postalCode?: string;
  /** The market's country; left out when not known (the session keeps its own market's). */
  countryCode?: string;
  phone?: string;
  email?: string;
}

export interface GuestContact {
  email?: string;
  phone?: string;
  fullName?: string;
}

// ─── Orders ──────────────────────────────────────────────────────────────────

export interface OrderLineSummary {
  orderLineId: string;
  lineNumber: number;
  productId: string | null;
  variantId: string | null;
  sku: string;
  productName: string | null;
  variantName: string | null;
  quantity: string;
  unitPrice: string;
  /** Before the offers (list price). */
  lineTotal: string;
  /** After the offers, VAT as in `unitPrice`. Older backends omit it. */
  discountedAmount?: string;
  /** What the line was paid, VAT included. Older backends omit it. */
  paidAmount?: string;
  currencyCode: string;
  imageUrl?: string | null;
  /** A free gift (gift with purchase). Older backends omit it. */
  isGift?: boolean;
  giftOfferLabel?: string | null;
  /** Taken off the order after it was placed: shown struck through, not counted. */
  cancelled?: boolean;
}

export interface OrderAddressSummary {
  /** "SHIPPING" | "BILLING" */
  addressType: string;
  fullName: string | null;
  address1: string | null;
  city: string | null;
  countryCode: string | null;
  postalCode: string | null;
}

export interface CheckoutStoreCredit {
  /** What this bag can use of the balance, its own part included (decimal string). */
  available: string;
  /** The shopper asked to pay with it. How much it pays is in the quote's `storeCreditApplied`. */
  selected: boolean;
  /** Why it cannot be used on this bag now. */
  refusal: "GIFT_CARD_IN_BAG" | "NO_ACCOUNT" | null;
}

export interface OrderCustomerSummary {
  customerId: string | null;
  email: string | null;
  fullName: string | null;
  isGuest: boolean;
}

export interface OrderTotals {
  subtotal: string;
  discount: string;
  shipping: string;
  tax: string;
  total: string;
  /** Tenders applied before the card/COD payment (API: totals.*). */
  loyaltyApplied?: string | null;
  giftCardApplied?: string | null;
  storeCreditApplied?: string | null;
  /** What the selected payment method actually collects. */
  amountPayable?: string | null;
  /** The market's payable rounding (≤ 0): the order total was paid rounded down. */
  payableRounding?: string | null;
}

export interface OrderTimelineEvent {
  eventType: string;
  title: string | null;
  occurredAt: string;
}

export interface GuestTrackingResponse {
  orderNumber: string | null;
  /** One-time — only issued on first creation. */
  orderAccessToken: string | null;
  trackingToken: string | null;
  previouslyIssued: boolean;
  message: string;
}

/** An order linked to another by the thank-you page offer (UAE-G1467). */
export interface LinkedOrder {
  orderId: string;
  orderNumber: string | null;
}

export interface OrderResponse {
  /**
   * Whether the platform emails this order's confirmation (D140). Absent from older servers (the
   * page then keeps its earlier wording).
   */
  receiptEmail?: { willSend: boolean };
  /** Thank-you page offer (UAE-G1467): the order this one was added to; it ships with that order. */
  addOnOf?: LinkedOrder | null;
  /** Orders added to this one from its thank-you page; they ship with it. */
  addOns?: LinkedOrder[];
  orderId: string;
  orderNumber: string | null;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  /** Where the order is for its customer, as the server decides it (UAE-G460). */
  customerState: CustomerOrderState;
  /** How to pay while the order waits for its bank transfer (ST-22). Absent from older servers. */
  bankTransfer?: StoreSchema<"StorefrontBankTransferDto"> | null;
  checkoutSessionId: string | null;
  cartId: string | null;
  customer: OrderCustomerSummary;
  lines: OrderLineSummary[];
  addresses: OrderAddressSummary[];
  totals: OrderTotals;
  /** The tax the order was priced with: label in every language, inclusive or added (UAE-G451). */
  taxDisplay: StorefrontTaxDisplay;
  currency: string;
  selectedPaymentMethod:
    | (OrderMethodSummary & {
        providerCode: string | null;
        /**
         * The card that paid (scheme code, its name from the card catalogue (UAE-G1230; missing
         * from an older backend), last four digits), when known.
         */
        card?: { brand: string | null; brandName?: string | null; last4: string | null } | null;
        /** D201: how the order was paid, worded for shoppers; never the gateway. */
        paidWith?: PaidWithSummary | null;
        /** D218: the cards the method takes in the order's market (scheme codes), for the card page. */
        acceptedCardBrands?: string[];
        /** UAE-G1230: the same cards with their names (missing from an older backend). */
        acceptedCards?: { code: string; name: string }[];
      })
    | null;
  selectedDeliveryMethod: OrderMethodSummary & { partnerCode: string | null } | null;
  timeline: OrderTimelineEvent[];
  /**
   * The order's offers per line in the bag's shape (lines keyed by orderLineId), frozen when it was
   * placed: an order line shows the bag's offer tags, bundle pill and offer price. Older backends
   * omit it.
   */
  promotions?: PromotionSnapshotV1 | null;
  /** The day the order should arrive by, from the days promised at checkout; null when none was. */
  estimatedDeliveryAt?: string | null;
  /** `false` on an idempotent replay of an order that already existed. */
  created: boolean;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
  guestTracking?: GuestTrackingResponse | null;
}

// ─── Payment ─────────────────────────────────────────────────────────────────

export interface StripePaymentMetadata {
  publishableKey?: string;
  clientSecret?: string;
  [key: string]: unknown;
}

export interface PaymentInitiationResponse {
  orderId: string;
  paymentTransactionId: string;
  paymentAttemptId: string | null;
  paymentStatus: string;
  paymentMethod: { providerCode: string; methodCode: string };
  providerCode: string;
  amount: string;
  currency: string;
  /** "SUCCESS" | "PENDING_PROVIDER_EXECUTION" */
  paymentExecutionStatus: string;
  /** "REDIRECT" = hosted gateway page · "INLINE_CARD" = Stripe Elements or Paymob Pixel · null = no gateway step */
  paymentAction: string | null;
  redirectUrl: string | null;
  clientSecret: string | null;
  requiresProviderExecution: boolean;
  providerExecutionAvailable: boolean;
  outboxEventId: string | null;
  warnings: string[];
  metadata?: StripePaymentMetadata | null;
}

export interface OrderPaymentStatusResponse {
  orderId: string;
  /** PENDING | AUTHORIZED | PAID | FAILED | DECLINED | CANCELLED | REFUNDED */
  orderPaymentStatus: string;
  payments: Array<{
    paymentTransactionId: string;
    status: string;
    providerCode: string;
    methodCode: string;
    amount: string;
    currency: string;
    paymentExecutionStatus: string;
    paymentAction: string | null;
    redirectUrl: string | null;
    requiresProviderExecution: boolean;
    providerExecutionAvailable: boolean;
  }>;
}
