import { describe, expect, it, vi } from "vitest";

import { KeyedError } from "@/lib/i18n/keyedError";
import { createTranslator, englishTranslator } from "@/lib/i18n/messages";
import ar from "@/messages/ar.json";

import type { PaymentRecoveryStatus } from "../types/subscription.types";
import { authenticateRenewalPayment } from "./renewalAuthentication";
import {
  RENEWAL_HELD_REASONS,
  SUBSCRIPTION_EVENT_TYPES,
  recoveryStatusLines,
  renewalNotice,
  subscriptionEventLabel,
} from "./subscriptionWording";

const arabic = createTranslator("ar", ar);
const date = (iso: string) => `D(${iso.slice(0, 10)})`;
const RAW_CODE = /\b[A-Z]{2,}(?:_[A-Z]+)+\b/;

function recovery(status: PaymentRecoveryStatus, extra: Partial<Parameters<typeof recoveryStatusLines>[0]> = {}) {
  return {
    cycleNumber: 2,
    status,
    retryEligible: false,
    customerActionRequired: false,
    retriesRemaining: null,
    nextAutomaticRetryAt: null,
    ...extra,
  };
}

describe("subscription wording", () => {
  it("words every event type in English and Arabic, never as the raw code", () => {
    const seen = new Set<string>();
    for (const type of SUBSCRIPTION_EVENT_TYPES) {
      const en = subscriptionEventLabel(type, englishTranslator);
      const inArabic = subscriptionEventLabel(type, arabic);
      expect(en).not.toMatch(RAW_CODE);
      expect(inArabic).not.toMatch(/[A-Za-z]/);
      seen.add(en);
    }
    // One sentence per type (no two types share wording by accident).
    expect(seen.size).toBe(SUBSCRIPTION_EVENT_TYPES.length);
    expect(subscriptionEventLabel("A_TYPE_ADDED_LATER", englishTranslator)).toBe("Subscription updated");
  });

  it("words every held reason, and an unknown reason neutrally", () => {
    for (const reason of RENEWAL_HELD_REASONS) {
      const notice = renewalNotice({ state: "HELD", heldReason: reason, nextAttemptAt: null }, arabic, date);
      expect(notice?.tone).toBe("warning");
      expect(notice?.text).not.toMatch(/[A-Za-z]/);
    }
    expect(renewalNotice({ state: "HELD", heldReason: "NEW_REASON", nextAttemptAt: null }, englishTranslator, date)?.text).toBe(
      "Your renewal is on hold. Our team will contact you.",
    );
    expect(renewalNotice({ state: "RETRYING", heldReason: null, nextAttemptAt: "2026-12-01T00:00:00Z" }, englishTranslator, date)?.text).toBe(
      "We’ll retry your renewal payment on D(2026-12-01).",
    );
    expect(renewalNotice({ state: "SCHEDULED", heldReason: null, nextAttemptAt: null }, englishTranslator, date)).toBeNull();
    expect(renewalNotice(null, englishTranslator, date)).toBeNull();
  });

  it("words every payment recovery status, with the retry date and retries left", () => {
    const statuses: PaymentRecoveryStatus[] = [
      "FAILED",
      "ACTION_REQUIRED",
      "PROCESSING",
      "RECONCILIATION_REQUIRED",
      "ORDER_RECOVERY",
      "RETRY_SCHEDULED",
    ];
    for (const status of statuses) {
      const lines = recoveryStatusLines(recovery(status), arabic, date);
      expect(lines.length).toBeGreaterThan(0);
      for (const line of lines) expect(line).not.toMatch(/[A-Za-z]/);
    }
    expect(recoveryStatusLines(recovery("NONE"), englishTranslator, date)).toEqual([]);
    expect(
      recoveryStatusLines(
        recovery("RETRY_SCHEDULED", { nextAutomaticRetryAt: "2026-12-03T08:00:00Z", retriesRemaining: 1 }),
        englishTranslator,
        date,
      ),
    ).toEqual(["We’ll try this payment again on D(2026-12-03).", "1 automatic retry left."]);
    expect(recoveryStatusLines(recovery("RETRY_SCHEDULED", { retriesRemaining: 0 }), arabic, date)[1]).toBe(
      arabic("subs.recovery.retriesRemaining", { count: 0 }),
    );
  });
});

describe("renewal bank authentication", () => {
  const session = { cycleNumber: 2, providerCode: "stripe", publishableKey: "pk_live_x", clientSecret: "pi_secret" };
  const detail = { id: "sub-1" } as never;

  it("loads Stripe with the returned key, runs the next action, then lets the backend reconcile", async () => {
    const order: string[] = [];
    const handleNextAction = vi.fn(async () => {
      order.push("bank");
      return {} as never;
    });
    const result = await authenticateRenewalPayment({
      start: async () => {
        order.push("start");
        return session;
      },
      loadStripe: async (key) => {
        order.push(`stripe:${key}`);
        return { handleNextAction, confirmPayment: vi.fn() as never };
      },
      complete: async () => {
        order.push("complete");
        return detail;
      },
    });
    expect(order).toEqual(["start", "stripe:pk_live_x", "bank", "complete"]);
    expect(handleNextAction).toHaveBeenCalledWith({ clientSecret: "pi_secret" });
    expect(result).toEqual({ kind: "completed", detail, bankMessage: null });
  });

  it("F58: a payment the bank wanted to check off-session is confirmed again with the saved card", async () => {
    const handleNextAction = vi.fn();
    const confirmPayment = vi.fn(async () => ({}) as never);
    const result = await authenticateRenewalPayment({
      start: async () => ({ ...session, paymentMethodId: "pm_3184" }),
      loadStripe: async () => ({ handleNextAction: handleNextAction as never, confirmPayment }),
      complete: async () => detail,
      returnUrl: "http://sa.localhost:3004/account/subscription/sub-1",
    });
    expect(confirmPayment).toHaveBeenCalledWith({
      clientSecret: "pi_secret",
      confirmParams: { payment_method: "pm_3184", return_url: "http://sa.localhost:3004/account/subscription/sub-1" },
      redirect: "if_required",
    });
    expect(handleNextAction).not.toHaveBeenCalled();
    expect(result).toEqual({ kind: "completed", detail, bankMessage: null });
  });

  it("completes even when the bank refuses or Stripe throws, and passes the bank's words on", async () => {
    const complete = vi.fn(async () => detail);
    const refused = await authenticateRenewalPayment({
      start: async () => session,
      loadStripe: async () => ({
        handleNextAction: async () => ({ error: { message: " Declined by bank. " } }) as never,
        confirmPayment: vi.fn() as never,
      }),
      complete,
    });
    expect(refused).toEqual({ kind: "completed", detail, bankMessage: "Declined by bank." });
    await authenticateRenewalPayment({
      start: async () => session,
      loadStripe: async () => ({
        handleNextAction: async () => {
          throw new Error("PaymentIntent is not in requires_action");
        },
        confirmPayment: vi.fn() as never,
      }),
      complete,
    });
    expect(complete).toHaveBeenCalledTimes(2);
  });

  it("stops before Stripe for a provider without a card form, and when Stripe cannot load", async () => {
    const complete = vi.fn(async () => detail);
    const loadStripe = vi.fn(async () => null);
    await expect(
      authenticateRenewalPayment({ start: async () => ({ ...session, providerCode: "paymob" }), loadStripe, complete }),
    ).resolves.toEqual({ kind: "provider_unavailable" });
    expect(loadStripe).not.toHaveBeenCalled();
    await expect(authenticateRenewalPayment({ start: async () => session, loadStripe, complete })).rejects.toBeInstanceOf(KeyedError);
    expect(complete).not.toHaveBeenCalled();
  });

  it("propagates the server's refusal (start or complete) unchanged", async () => {
    const refusal = new Error("SUB_PAYMENT_AUTHENTICATION_NOT_NEEDED");
    await expect(
      authenticateRenewalPayment({
        start: async () => {
          throw refusal;
        },
        loadStripe: async () => null,
        complete: async () => detail,
      }),
    ).rejects.toBe(refusal);
  });
});
