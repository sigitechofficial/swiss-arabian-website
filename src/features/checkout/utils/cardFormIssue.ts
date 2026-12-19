import { ApiClientError } from "@/lib/api/apiError";
import { sendCardFormEvent, type InlineFormNotReadyReason } from "../api/checkout.service";

/**
 * Why a card form (Paymob Pixel or Stripe) is not on the page, and what checkout does about it
 * (owner, Azure dev 2026-12-18: Card Information stayed grey for good, with nothing said). Every
 * way the form can fail ends in words in the shopper's language with Try again; the failures that
 * are safe to repeat are repeated by themselves first (CARD_FORM_AUTO_RETRY_MS), and every failure,
 * retry and recovery is reported (reportCardFormEvent) so staff can see it.
 */
export type CardFormProvider = "paymob" | "stripe";

/** Where it failed: preparing the session (our backend), the provider's script, mounting it, the provider's own answer, or its card frame. */
export type CardFormStage = "session" | "script" | "mount" | "provider" | "frame";

export type CardFormIssueReason =
  | InlineFormNotReadyReason
  /** Our inline-form call took longer than INLINE_FORM_REQUEST_TIMEOUT_MS. */
  | "timeout"
  /** No answer at all (offline, connection reset, e.g. a replica going away). */
  | "network"
  /** 5xx / gateway answer from our API. */
  | "server"
  /** Any other refusal from our API (4xx). */
  | "refused"
  /** The provider's script did not load. */
  | "script_failed"
  /** The provider's script loaded but could not start the form. */
  | "mount_failed"
  /** The card form did not show within CARD_FORM_LIMIT_MS. */
  | "frame_timeout";

/** What the shopper is told: the form failed (Try again helps), or card payment is not available now (choose another way). */
export type CardFormIssueKind = "failed" | "unavailable";

export type CardFormIssue = { reason: CardFormIssueReason; kind: CardFormIssueKind };

/**
 * Waits before each automatic retry. Two retries, then the shopper's Try again. Short: a failed
 * request after a scale-in or a dropped connection usually succeeds at once on the next replica.
 */
export const CARD_FORM_AUTO_RETRY_MS = [1000, 4000] as const;

/**
 * How long a card form (Paymob or Stripe) may take before the shopper is told it did not load,
 * with Try again and the other ways to pay (tester 2026-12-12). The load itself goes on (D217).
 */
export const CARD_FORM_LIMIT_MS = 15_000;

/** Longest our inline-form request may take before it is given up (then retried, see above). */
export const INLINE_FORM_REQUEST_TIMEOUT_MS = 12_000;

/** The wait before automatic retry number `retriesUsed + 1`, or null when none is left. */
export function autoRetryDelay(retriesUsed: number): number | null {
  return CARD_FORM_AUTO_RETRY_MS[retriesUsed] ?? null;
}

/** A failed inline-form request, by cause. */
export function requestFailureReason(error: unknown): CardFormIssueReason {
  if (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError")) {
    return "timeout";
  }
  if (error instanceof ApiClientError) {
    return error.status >= 500 || error.status === 0 ? "server" : "refused";
  }
  return "network";
}

/**
 * Whether repeating the same step is safe and may help. Preparing the session is safe (the backend
 * finds the session it already prepared for this checkout and total, under a lock per checkout), as
 * is loading the script or mounting the form again (no payment is made). `no_provider_selected` and
 * `wallet_method` contradict the choice the page holds (a reply to an older choice): asked once more.
 */
export function retriesBySelf(reason: CardFormIssueReason): boolean {
  switch (reason) {
    case "timeout":
    case "network":
    case "server":
    case "script_failed":
    case "mount_failed":
    case "provider_error":
    case "no_provider_selected":
    case "wallet_method":
      return true;
    default:
      return false;
  }
}

/** Card payment cannot work here now (no account in this market): say so, rather than "try again". */
export function issueKind(reason: CardFormIssueReason): CardFormIssueKind {
  return reason === "no_account" ? "unavailable" : "failed";
}

export function cardFormIssue(reason: CardFormIssueReason): CardFormIssue {
  return { reason, kind: issueKind(reason) };
}

/* ------------------------------------------------------------------ reporting */

export type CardFormEventOutcome = "failed" | "retrying" | "recovered";

export type CardFormEvent = {
  provider: CardFormProvider;
  stage: CardFormStage;
  reason: CardFormIssueReason;
  outcome: CardFormEventOutcome;
  /** Automatic retries used so far in this chain (0 = first try). */
  attempt: number;
  /** Time since this card form started loading. */
  elapsedMs: number;
};

let reportCheckoutId: string | null = null;
const sent = new Set<string>();
/** At most this many events per page: a form failing in a loop must not flood the log. */
const MAX_EVENTS_PER_PAGE = 30;

/** The checkout the card form belongs to (set by useCheckout): events are filed under it. */
export function setCardFormReportCheckout(checkoutSessionId: string | null): void {
  reportCheckoutId = checkoutSessionId;
}

/**
 * Logs the event in the browser and sends it to the backend log (`card_form_event`), once per
 * distinct event on this page. Carries no card or personal data. Never throws.
 */
export function reportCardFormEvent(event: CardFormEvent): void {
  if (typeof window === "undefined") return;
  const detail = { ...event, elapsedMs: Math.round(event.elapsedMs) };
  if (event.outcome === "recovered") console.info("[checkout] card form recovered", detail);
  else console.warn("[checkout] card form issue", detail);
  const checkoutSessionId = reportCheckoutId;
  if (!checkoutSessionId) return;
  const key = `${checkoutSessionId}|${event.provider}|${event.stage}|${event.reason}|${event.outcome}|${event.attempt}`;
  if (sent.has(key) || sent.size >= MAX_EVENTS_PER_PAGE) return;
  sent.add(key);
  try {
    void sendCardFormEvent(checkoutSessionId, {
      ...event,
      elapsedMs: Math.max(0, Math.min(Math.round(event.elapsedMs), 3_600_000)),
    }).catch(() => undefined);
  } catch {
    // Reporting must never break the card form.
  }
}

/** Tests only. */
export function resetCardFormReports(): void {
  sent.clear();
  reportCheckoutId = null;
}
