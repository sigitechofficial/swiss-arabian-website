"use client";

import { toastFailure } from "@/components/ui/Toaster";
import { ApiClientError } from "@/lib/api/apiError";
import { useRef, useState } from "react";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { accountPanel, accountPanelBody, accountPrimaryCta, orderNotice, orderNoticeTone } from "@/styles/accountChrome";
import type { SubscriptionManagementActions, SubscriptionPaymentRecovery } from "../types/subscription.types";
import { paymentRetryError } from "../utils/subscriptionManagement";
import { recoveryStatusLines, type DateWording } from "../utils/subscriptionWording";
import type { RenewalAuthenticationResult } from "../utils/renewalAuthentication";
import { SubscriptionErrorNotice } from "./SubscriptionStates";

type Props = {
  recovery: SubscriptionPaymentRecovery;
  actions: Pick<SubscriptionManagementActions, "canRetryPayment" | "canAuthenticatePayment" | "canReplacePaymentMethod">;
  formatDate: DateWording;
  onRetry: () => Promise<void>;
  onRefresh: () => Promise<void>;
  /** Runs the bank authentication and stores the returned subscription view. */
  onAuthenticate: () => Promise<RenewalAuthenticationResult>;
  /** The month this payment is for, as the customer reads it ("January"). */
  monthLabel?: string | null;
  /** The amount of that payment ("AED 249.00"). */
  amountLabel?: string | null;
  /**
   * The subscription paused after every try failed: a new card takes nothing now, and resuming
   * closes this month unpaid (no box), so only the next month is charged.
   */
  paused?: boolean;
  /** The subscription is cancelled: the unpaid month is neither charged nor sent. */
  cancelled?: boolean;
};

/**
 * A renewal payment that needs the shopper: its status in words, and only the
 * controls the backend allows (`actions`): authenticate with the bank, retry,
 * or change the card (in the billing panel).
 */
export function SubscriptionPaymentRecoverySection({ recovery, actions, formatDate, onRetry, onRefresh, onAuthenticate, monthLabel = null, amountLabel = null, paused = false, cancelled = false }: Props) {
  const t = useShopCopy();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authFailure, setAuthFailure] = useState<unknown>(null);
  const [authNotes, setAuthNotes] = useState<string[]>([]);
  // The customer's retry was sent and the month is still unpaid: say so (the page alone did not change).
  const [retried, setRetried] = useState(false);
  const submitting = useRef(false);
  const retryVisible = actions.canRetryPayment;
  const statusLines = recoveryStatusLines(recovery, t, formatDate, paused, cancelled);
  const attention = recovery.status === "FAILED" || recovery.status === "ACTION_REQUIRED";
  const offerCardChange = actions.canReplacePaymentMethod && attention;
  const retryFailed = retried && (recovery.status === "FAILED" || recovery.status === "RETRY_SCHEDULED");

  async function confirm() {
    if (!retryVisible || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      await onRetry();
      setRetried(true);
      setConfirming(false);
    } catch (err) {
      const parsed = paymentRetryError(err, t);
      setError(parsed.message);
      toastFailure(parsed.message, { inline: true });
      try {
        await onRefresh();
      } catch {
        // The payment request is not sent again. The next attempt waits for a fresh detail response.
      }
      setConfirming(false);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  async function authenticate() {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setAuthFailure(null);
    setAuthNotes([]);
    try {
      const result = await onAuthenticate();
      // D170: the shopper is on their way to the gateway's own page; this page reads the result
      // when they come back.
      if (result.kind === "redirected") return;
      if (result.kind === "provider_unavailable") {
        setAuthNotes([t("subs.payment.providerUnavailable")]);
      } else if (result.bankMessage) {
        // The bank refused or the shopper closed its window; the view above is the backend's reading.
        // Stripe words the bank's answer in the page's language (Stripe.js locale).
        setAuthNotes([t("subs.auth.notConfirmed"), result.bankMessage]);
      } else {
        setAuthNotes([t("subs.auth.done")]);
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "SUB_PAYMENT_AUTHENTICATION_NOT_NEEDED") {
        // The payment was settled meanwhile (paid or failed): show the page as it is now instead of
        // asking the customer to refresh it.
        try {
          await onRefresh();
        } catch {
          // The note below still says what happened; the next load shows the state.
        }
        setAuthNotes([t("subs.auth.alreadySettled")]);
      } else if (err instanceof ApiClientError && err.code === "SUB_PAYMENT_AUTHENTICATION_UNAVAILABLE") {
        // Still waiting on the bank, but the approval can't be done on this site: say so plainly.
        setAuthNotes([t("subs.auth.cannotCompleteHere")]);
      } else {
        setAuthFailure(err);
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <section className={accountPanel} aria-labelledby="payment-recovery">
      <div className={`${accountPanelBody} flex flex-col gap-3`}>
        <h2 id="payment-recovery" className="m-0 text-body-lg font-semibold">
          {/* U118: the customer's month ("January payment"), not "Payment recovery · Month 3". */}
          {monthLabel ? t("subs.recovery.titleMonth", { month: monthLabel }) : t("subs.recovery.title")}
        </h2>
        {!monthLabel && recovery.cycleNumber != null ? (
          <p className="m-0 text-body-sm">{t("subs.club.monthN", { month: recovery.cycleNumber })}</p>
        ) : null}
        {/* While the bank's approval is offered, one plain line below says it all (no second notice). */}
        {(actions.canAuthenticatePayment ? [] : statusLines).map((line) => (
          <p
            key={line}
            className={`${orderNotice} ${attention ? orderNoticeTone.error : orderNoticeTone.info}`}
            role="status"
          >
            {line}
          </p>
        ))}
        {actions.canAuthenticatePayment ? (
          <div className="flex flex-col gap-2">
            <p className="m-0 text-body-sm">
              {amountLabel && monthLabel
                ? t("subs.auth.hintAmount", { amount: amountLabel, month: monthLabel })
                : t("subs.auth.hint")}
            </p>
            <button
              type="button"
              className={`${accountPrimaryCta} w-fit max-[599px]:w-full disabled:opacity-60`}
              disabled={busy}
              onClick={() => void authenticate()}
            >
              {busy ? t("subs.auth.working") : t("subs.auth.button")}
            </button>
          </div>
        ) : null}
        {authNotes.length ? (
          <div role="status">
            {authNotes.map((note) => (
              <p key={note} className="m-0 text-body-sm">
                {note}
              </p>
            ))}
          </div>
        ) : null}
        {authFailure ? <SubscriptionErrorNotice error={authFailure} fallback={t("subs.auth.failed")} /> : null}
        {retryFailed ? (
          <p className={`${orderNotice} ${orderNoticeTone.error}`} role="alert">
            {t("subs.recovery.retryFailed")}
          </p>
        ) : null}
        {offerCardChange ? (
          <p className="m-0 text-body-sm">
            {/* No retry offered (the card cannot be charged): changing the card is what pays the month,
                unless the subscription paused: then the card is changed and the subscription resumed. */}
            {paused
              ? t("subs.recovery.changeCardPaused")
              : retryVisible
                ? t("subs.recovery.changeCardHint")
                : t("subs.recovery.changeCardNoRetry")}
          </p>
        ) : null}
        {confirming && retryVisible ? (
          <div>
            <p className="m-0 text-body-sm">
              {t("subs.recovery.confirmText")}
            </p>
            <button type="button" className={`mt-3 ${accountPrimaryCta} disabled:opacity-60`} disabled={busy} onClick={() => void confirm()}>
              {t("subs.recovery.confirm")}
            </button>
            <button type="button" className="ms-3 h-11 underline" disabled={busy} onClick={() => setConfirming(false)}>
              {t("subs.recovery.keep")}
            </button>
          </div>
        ) : null}
        {retryVisible && !confirming ? (
          <button
            type="button"
            className={`${accountPrimaryCta} w-fit max-[599px]:w-full disabled:opacity-60`}
            disabled={busy}
            onClick={() => setConfirming(true)}
          >
            {t("subs.recovery.retry")}
          </button>
        ) : null}
        {error ? (
          <p className="m-0 text-body-sm" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
