import type { MessageKey, Translator } from "@/lib/i18n/messages";

import type {
  PaymentFailureReason,
  PaymentRecoveryStatus,
  RenewalHeldReason,
  SubscriptionPaymentRecovery,
  SubscriptionRenewal,
} from "../types/subscription.types";

/**
 * Words for the codes the subscription API returns (payment recovery status,
 * renewal state and held reason, event types). The API sends codes only; a
 * code this website does not know reads as a plain neutral sentence, never as
 * the raw code.
 */

/** Formats an ISO date the way the page shows dates (market time zone, page language). */
export type DateWording = (iso: string) => string;

export const SUBSCRIPTION_EVENT_TYPES = [
  "REGISTERED",
  "SELECTION_UPDATED",
  "MODE_CHANGED",
  "QUEUE_UPDATED",
  "CANCELLED",
  "ACTIVATED",
  "PAUSED",
  "RESUMED",
  "SKIPPED",
  "PAYMENT_SUCCEEDED",
  "PAYMENT_FAILED",
  "PAYMENT_ACTION_REQUIRED",
  "PAYMENT_METHOD_CHANGED",
  "RETRY_SCHEDULED",
  "RETRIES_EXHAUSTED",
  "RENEWAL_HELD",
  "RENEWAL_RELEASED",
  "ADMIN_ORDER_PLACED",
  "EXPIRED",
] as const;

export type SubscriptionEventType = (typeof SUBSCRIPTION_EVENT_TYPES)[number];

const EVENT_LABELS: Record<SubscriptionEventType, MessageKey> = {
  REGISTERED: "subs.event.registered",
  SELECTION_UPDATED: "subs.event.selectionUpdated",
  MODE_CHANGED: "subs.event.modeChanged",
  QUEUE_UPDATED: "subs.event.queueUpdated",
  CANCELLED: "subs.event.cancelled",
  ACTIVATED: "subs.event.activated",
  PAUSED: "subs.event.paused",
  RESUMED: "subs.event.resumed",
  SKIPPED: "subs.event.skipped",
  PAYMENT_SUCCEEDED: "subs.event.paymentSucceeded",
  PAYMENT_FAILED: "subs.event.paymentFailed",
  PAYMENT_ACTION_REQUIRED: "subs.event.paymentActionRequired",
  PAYMENT_METHOD_CHANGED: "subs.event.paymentMethodChanged",
  RETRY_SCHEDULED: "subs.event.retryScheduled",
  RETRIES_EXHAUSTED: "subs.event.retriesExhausted",
  RENEWAL_HELD: "subs.event.renewalHeld",
  RENEWAL_RELEASED: "subs.event.renewalReleased",
  ADMIN_ORDER_PLACED: "subs.event.adminOrderPlaced",
  EXPIRED: "subs.event.expired",
};

function isEventType(value: string): value is SubscriptionEventType {
  return Object.hasOwn(EVENT_LABELS, value);
}

export function subscriptionEventLabel(eventType: string, t: Translator): string {
  return t(isEventType(eventType) ? EVENT_LABELS[eventType] : "subs.event.other");
}

export const RENEWAL_HELD_REASONS = [
  "CARD_UNUSABLE",
  "PRICE_SNAPSHOT_INVALID",
  "NO_ELIGIBLE_FRAGRANCE",
  "PAYMENT_ACTION_REQUIRED",
  "RETRIES_EXHAUSTED",
  "PAYMENT_PROVIDER_UNAVAILABLE",
  "NO_SAVED_CARD",
] as const satisfies readonly RenewalHeldReason[];

const HELD_REASON_LABELS: Record<RenewalHeldReason, MessageKey> = {
  CARD_UNUSABLE: "subs.renewal.held.cardUnusable",
  PRICE_SNAPSHOT_INVALID: "subs.renewal.held.priceInvalid",
  NO_ELIGIBLE_FRAGRANCE: "subs.renewal.held.noFragrance",
  PAYMENT_ACTION_REQUIRED: "subs.renewal.held.actionRequired",
  RETRIES_EXHAUSTED: "subs.renewal.held.retriesExhausted",
  PAYMENT_PROVIDER_UNAVAILABLE: "subs.renewal.held.providerUnavailable",
  NO_SAVED_CARD: "subs.renewal.held.noSavedCard",
};

function isHeldReason(value: string | null): value is RenewalHeldReason {
  return value != null && Object.hasOwn(HELD_REASON_LABELS, value);
}

/**
 * The renewal's state as the shopper reads it, or null when there is nothing
 * to say beyond the next billing date (SCHEDULED, NONE).
 */
export function renewalNotice(
  renewal: SubscriptionRenewal | null | undefined,
  t: Translator,
  date: DateWording,
): { tone: "info" | "warning"; text: string } | null {
  if (!renewal) return null;
  if (renewal.state === "HELD") {
    const reason = renewal.heldReason;
    return {
      tone: "warning",
      text: t(isHeldReason(reason) ? HELD_REASON_LABELS[reason] : "subs.renewal.held.other"),
    };
  }
  if (renewal.state === "RETRYING") {
    return {
      tone: "info",
      text: renewal.nextAttemptAt
        ? t("subs.renewal.retryingOn", { date: date(renewal.nextAttemptAt) })
        : t("subs.renewal.retrying"),
    };
  }
  return null;
}

const RECOVERY_STATUS_LABELS: Record<Exclude<PaymentRecoveryStatus, "NONE" | "RETRY_SCHEDULED">, MessageKey> = {
  FAILED: "subs.recovery.status.failed",
  ACTION_REQUIRED: "subs.recovery.status.actionRequired",
  PROCESSING: "subs.recovery.processing",
  RECONCILIATION_REQUIRED: "subs.recovery.verifying",
  ORDER_RECOVERY: "subs.recovery.orderInProgress",
};

/** Why the last attempt failed, in the customer's words (OTHER: no reason line). */
const FAILURE_REASON_LABELS: Partial<Record<PaymentFailureReason, MessageKey>> = {
  CARD_EXPIRED: "subs.recovery.reason.cardExpired",
  CARD_DECLINED: "subs.recovery.reason.cardDeclined",
  INSUFFICIENT_FUNDS: "subs.recovery.reason.insufficientFunds",
  CARD_UNAVAILABLE: "subs.recovery.reason.cardUnavailable",
};

/**
 * The payment recovery status in words: one sentence for the status and, for a
 * scheduled automatic retry, when it runs and how many remain.
 */
export function recoveryStatusLines(
  recovery: SubscriptionPaymentRecovery,
  t: Translator,
  date: DateWording,
): string[] {
  if (recovery.status === "NONE") return [];
  const reasonKey = recovery.failureReason ? FAILURE_REASON_LABELS[recovery.failureReason] : undefined;
  const reason = reasonKey ? [t(reasonKey)] : [];
  if (recovery.status === "RETRY_SCHEDULED") {
    const lines = [
      recovery.nextAutomaticRetryAt
        ? t("subs.recovery.status.retryScheduledOn", { date: date(recovery.nextAutomaticRetryAt) })
        : t("subs.recovery.status.retryScheduled"),
      ...reason,
    ];
    if (recovery.retriesRemaining != null) {
      lines.push(t("subs.recovery.retriesRemaining", { count: recovery.retriesRemaining }));
    }
    return lines;
  }
  const key = (RECOVERY_STATUS_LABELS as Record<string, MessageKey | undefined>)[recovery.status];
  return [t(key ?? "subs.recovery.status.other"), ...(recovery.status === "FAILED" ? reason : [])];
}
