import type { SubscriptionCheckoutView } from "../api/subscription.api";
import type {
  SubscriptionBillingCycleView,
  SubscriptionDetail,
  SubscriptionManagementActions,
  SubscriptionPaymentMethod,
  SubscriptionPaymentRecovery,
  SubscriptionUpcomingMonth,
} from "../types/subscription.types";

/*
 * Whole subscription answers for tests, in the backend's published shape (J7): a test names only
 * what it is about, and a field the backend adds shows up here once instead of in every test.
 */

type QueueRow = SubscriptionDetail["queue"][number];
type Fragrance = NonNullable<SubscriptionUpcomingMonth["fragrance"]>;
type SurpriseMonth = NonNullable<
  SubscriptionDetail["surpriseSchedule"]
>["months"][number];

/**
 * Every action off; the market lets customers pause (up to 3 months), skip the next box and not
 * move the date, as the backend's self-service rules say (each test turns on what it needs).
 */
export function someActions(overrides: Partial<SubscriptionManagementActions> = {}): SubscriptionManagementActions {
  return {
    canPause: false,
    canResume: false,
    canSkip: false,
    canCancel: false,
    canChangeAddress: false,
    canReplacePaymentMethod: false,
    canEditQueue: false,
    canChangeMode: false,
    canRetryPayment: false,
    canAuthenticatePayment: false,
    canContinueCheckout: false,
    selfService: {
      pause: { allowed: true, maxMonths: 3, options: [] },
      skip: { allowed: true, months: [{ cycleNumber: 2, chargeAt: "2026-11-22T12:30:20.177Z" }] },
      moveDate: { allowed: false, minDays: 0, maxDays: 0 },
    },
    ...overrides,
  };
}

export function aQueueItem(
  overrides: Partial<QueueRow> &
    Pick<QueueRow, "variantId" | "sku" | "position">,
): QueueRow {
  return {
    productId: `product-${overrides.variantId}`,
    name: null,
    imageUrl: null,
    quantity: 1,
    ...overrides,
  };
}

export function aFragrance(
  overrides: Partial<Fragrance> & Pick<Fragrance, "variantId" | "sku">,
): Fragrance {
  return {
    productId: `product-${overrides.variantId}`,
    name: null,
    imageUrl: null,
    ...overrides,
  };
}

export function aSurpriseMonth(
  overrides: Partial<SurpriseMonth> &
    Pick<SurpriseMonth, "position" | "variantId" | "sku">,
): SurpriseMonth {
  return {
    productId: `product-${overrides.variantId}`,
    name: null,
    imageUrl: null,
    ...overrides,
  };
}

function monthStart(cycleNumber: number): string {
  return new Date(Date.UTC(2026, 9 + cycleNumber - 1, 22)).toISOString();
}

/** A month of the agreement: a paid box with no order yet unless the test gives one. */
export function aCycle(
  overrides: Partial<SubscriptionBillingCycleView> &
    Pick<SubscriptionBillingCycleView, "cycleNumber" | "status">,
): SubscriptionBillingCycleView {
  return {
    name: null,
    imageUrl: null,
    // Month n of an agreement registered on 22 Oct 2026.
    periodStart: monthStart(overrides.cycleNumber),
    periodEnd: monthStart(overrides.cycleNumber + 1),
    dueAt: null,
    planAmount: "60.00",
    discountAmount: "0.00",
    shippingAmount: "0.00",
    totalAmount: "60.00",
    taxAmount: "0.00",
    pricesIncludeVat: true,
    currencyCode: "AED",
    variantId: null,
    sku: null,
    gift: null,
    giftSkipReason: null,
    orderId: null,
    orderNumber: null,
    boxCancelled: false,
    customerState: null,
    shipmentStatus: null,
    trackingNumber: null,
    trackingUrl: null,
    ...overrides,
  };
}

export function aPaymentMethod(
  overrides: Partial<SubscriptionPaymentMethod> = {},
): SubscriptionPaymentMethod {
  return {
    brand: "visa",
    // UAE-G1230: the scheme's name from the backend's card catalogue.
    brandName: "Visa",
    last4: "4242",
    expiryMonth: 12,
    expiryYear: 2030,
    status: "ACTIVE",
    expired: false,
    wallet: null,
    labels: {},
    ...overrides,
  };
}

export function aRecovery(
  overrides: Partial<SubscriptionPaymentRecovery> = {},
): SubscriptionPaymentRecovery {
  return {
    cycleNumber: null,
    status: "NONE",
    retryEligible: false,
    customerActionRequired: false,
    retriesRemaining: null,
    nextAutomaticRetryAt: null,
    failureReason: null,
    ...overrides,
  };
}

/** An active monthly agreement in the UAE, nothing charged yet. */
export function anAgreement(
  overrides: Partial<SubscriptionDetail> = {},
): SubscriptionDetail {
  return {
    id: "sub-1",
    planId: "plan",
    planCode: "MONTHLY_65",
    planName: null,
    planVersionId: "ver",
    versionNumber: 1,
    customerAddressId: null,
    amount: "60.00",
    shippingMode: "INCLUDED",
    shippingAmount: "0.00",
    monthlyTotal: "60.00",
    currencyCode: "AED",
    intervalUnit: "MONTH",
    intervalCount: 1,
    selectionMode: "QUEUE",
    audience: "MEN",
    status: "ACTIVE",
    billingEnabled: true,
    nextBillingAt: "2026-11-22T12:30:20.177Z",
    nextChargeAt: null,
    registeredAt: "2026-10-22T00:00:00.000Z",
    cancelledAt: null,
    planStatus: "PUBLISHED",
    discount: null,
    imageUrl: null,
    billable: true,
    queue: [],
    surpriseSchedule: null,
    consent: null,
    billingCycles: [],
    upcomingMonths: [],
    planYear: { number: 1, firstCycle: 1, lastCycle: 12 },
    upcomingPrice: null,
    pausedAt: null,
    pauseReason: null,
    pauseUntil: null,
    resumedAt: null,
    renewalChargePending: false,
    renewal: { state: "SCHEDULED", heldReason: null, nextAttemptAt: null },
    actions: someActions(),
    testClock: null,
    clockNow: "2026-11-01T00:00:00.000Z",
    paymentMethod: null,
    paymentRecovery: aRecovery(),
    nextCharge: {
      amount: "60.00",
      discountAmount: "0.00",
      planAmount: "60.00",
      shippingAmount: "0.00",
      vatAddedAmount: "0.00",
      boxNumber: 2,
    },
    provisionalPreview: null,
    ...overrides,
  };
}

/** The first checkout of a new agreement, waiting for the card form. */
export function aCheckout(
  overrides: Partial<SubscriptionCheckoutView> = {},
): SubscriptionCheckoutView {
  return {
    subscriptionId: "sub-1",
    cycleReference: null,
    chargeMode: "CUSTOMER_PRESENT",
    status: "PENDING_ACTIVATION",
    billingEnabled: false,
    currencyCode: "AED",
    amount: "60.00",
    shippingAmount: "0.00",
    monthlyTotal: "60.00",
    taxAmount: null,
    discountAmount: null,
    pricesIncludeVat: null,
    chargeAmount: null,
    publishableKey: null,
    clientSecret: null,
    redirectUrl: null,
    providerCode: "STRIPE",
    // UAE-G1230: the cards the market's card method takes, named by the backend.
    acceptedCards: [
      { code: "VISA", name: "Visa" },
      { code: "MASTERCARD", name: "Mastercard" },
    ],
    customerPaymentStep: "CARD_FORM",
    testMode: true,
    paymentState: "NOT_STARTED",
    canRetryPayment: false,
    orderId: null,
    orderNumber: null,
    customerState: null,
    orderState: "NONE",
    ...overrides,
  };
}
