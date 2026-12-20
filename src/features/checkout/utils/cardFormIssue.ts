import { ApiClientError } from "@/lib/api/apiError";
import {
  sendCardFormEvent,
  type InlineFormNotReadyReason,
} from "../api/checkout.service";

/**
 * Why a card form (Paymob Pixel or Stripe) is not on the page, and what checkout does about it
 * (owner, Azure dev 2026-12-18: Card Information stayed grey for good, with nothing said). Every
 * way the form can fail ends in words in the shopper's language with Try again; the failures that
 * are safe to repeat are repeated by themselves first (CARD_FORM_AUTO_RETRY_MS), and every failure,
 * retry and recovery is reported (reportCardFormEvent) so staff can see it.
 */
export type CardFormProvider = "paymob" | "stripe";

/** Redirect gateways: only their start-payment call is timed (UAE-G1181). */
export type RedirectProvider = "telr" | "tabby" | "tamara" | "amwal";

/** Where it failed: preparing the session (our backend), the provider's script, mounting it, the provider's own answer, or its card frame. */
export type CardFormStage =
  "session" | "script" | "mount" | "provider" | "frame" | "redirect";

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
  | "frame_timeout"
  /** Nothing went wrong (a `loaded` event, UAE-G1181). */
  | "ok";

/** What the shopper is told: the form failed (Try again helps), or card payment is not available now (choose another way). */
export type CardFormIssueKind = "failed" | "unavailable";

export type CardFormIssue = {
  reason: CardFormIssueReason;
  kind: CardFormIssueKind;
};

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

/**
 * A card form still not shown this long after it started is started once more (its provider's own
 * request may hang with no timeout). Before this, at CARD_FORM_LIMIT_MS, only the message shows and the
 * load goes on: restarting at 15 s threw away loads that were about to finish (owner, Azure dev
 * 2026-12-19: 15 s became 30 s; UAE-G1181).
 */
export const CARD_FORM_RESTART_MS = 45_000;

/** Longest our inline-form request may take before it is given up (then retried, see above). */
export const INLINE_FORM_REQUEST_TIMEOUT_MS = 12_000;

/** The wait before automatic retry number `retriesUsed + 1`, or null when none is left. */
export function autoRetryDelay(retriesUsed: number): number | null {
  return CARD_FORM_AUTO_RETRY_MS[retriesUsed] ?? null;
}

/** A failed inline-form request, by cause. */
export function requestFailureReason(error: unknown): CardFormIssueReason {
  if (
    error instanceof DOMException &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  ) {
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
  // The picked method cannot be used for this checkout (over its limit, off in the market): another way.
  return reason === "no_account" || reason === "method_unavailable"
    ? "unavailable"
    : "failed";
}

export function cardFormIssue(reason: CardFormIssueReason): CardFormIssue {
  return { reason, kind: issueKind(reason) };
}

/* ------------------------------------------------------------------ reporting */

/** `loaded`: the form showed (or a redirect started), once per checkout, with its step times (UAE-G1181). */
export type CardFormEventOutcome =
  "failed" | "retrying" | "recovered" | "loaded";

export type CardFormEvent = {
  provider: CardFormProvider | RedirectProvider;
  stage: CardFormStage;
  reason: CardFormIssueReason;
  outcome: CardFormEventOutcome;
  /** Automatic retries used so far in this chain (0 = first try). */
  attempt: number;
  /** Time since this card form started loading. */
  elapsedMs: number;
  /** Step times, ms since the form started loading: the provider script, our session call, the frame shown. */
  scriptMs?: number;
  sessionMs?: number;
  frameMs?: number;
  /** The frame shown, ms from the shopper picking the card method: the whole wait (set by the reporter). */
  pickedMs?: number;
};

let reportCheckoutId: string | null = null;
/** When the shopper picked a card-form method; the next `loaded` report says how long ago (then cleared). */
let pickedAt: number | null = null;
const sent = new Set<string>();
/** Forms shown on this page so far: each `loaded` report is its own event (UAE-G1181, dev 2026-12-20). */
let loadedCount = 0;
/** At most this many events per page: a form failing in a loop must not flood the log. */
const MAX_EVENTS_PER_PAGE = 30;

/**
 * The shopper picked a method at this time: a card-form method (Paymob card, Stripe) with the time, any
 * other with null. The next `loaded` report carries `pickedMs` (UAE-G1181).
 */
export function setCardFormPickedAt(at: number | null): void {
  pickedAt = at;
}

/** The checkout the card form belongs to (set by useCheckout): events are filed under it. */
export function setCardFormReportCheckout(
  checkoutSessionId: string | null,
): void {
  reportCheckoutId = checkoutSessionId;
}

/**
 * Logs the event in the browser and sends it to the backend log (`card_form_event`), once per
 * distinct event on this page. Carries no card or personal data. Never throws.
 */
export function reportCardFormEvent(event: CardFormEvent): void {
  if (typeof window === "undefined") return;
  if (event.outcome === "loaded" && pickedAt != null) {
    event = { ...event, pickedMs: Date.now() - pickedAt };
    pickedAt = null;
  }
  const detail = { ...event, elapsedMs: Math.round(event.elapsedMs) };
  if (event.outcome === "loaded")
    console.info("[checkout] card form loaded", detail);
  else if (event.outcome === "recovered")
    console.info("[checkout] card form recovered", detail);
  else console.warn("[checkout] card form issue", detail);
  const checkoutSessionId = reportCheckoutId;
  if (!checkoutSessionId) return;
  // A failure or retry is said once per page; every form that shows is reported, so each pick's
  // `pickedMs` reaches the log (only the first did: the key was the same for every form).
  const shown = event.outcome === "loaded" ? `|${(loadedCount += 1)}` : "";
  const key = `${checkoutSessionId}|${event.provider}|${event.stage}|${event.reason}|${event.outcome}|${event.attempt}${shown}`;
  if (sent.has(key) || sent.size >= MAX_EVENTS_PER_PAGE) return;
  sent.add(key);
  try {
    const ms = (value: number | undefined) =>
      value == null
        ? undefined
        : Math.max(0, Math.min(Math.round(value), 3_600_000));
    void sendCardFormEvent(checkoutSessionId, {
      ...event,
      elapsedMs: ms(event.elapsedMs) ?? 0,
      scriptMs: ms(event.scriptMs),
      sessionMs: ms(event.sessionMs),
      frameMs: ms(event.frameMs),
      pickedMs: ms(event.pickedMs),
    }).catch(() => undefined);
  } catch {
    // Reporting must never break the card form.
  }
}

/** Tests only. */
export function resetCardFormReports(): void {
  sent.clear();
  reportCheckoutId = null;
  pickedAt = null;
  loadedCount = 0;
}
