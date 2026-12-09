"use client";

import type { StoreSchema } from "@/lib/api/storeApi";
import { useState, type FormEvent } from "react";
import { apiPost } from "@/lib/api/apiClient";
import { ApiClientError } from "@/lib/api/apiError";
import { resolveStorefrontContext } from "@/lib/storefront/context";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Version of the consent line every newsletter form shows (`newsletter.consent`). The backend
 * keeps it, with the words as shown, on the sign-up and on the customer's email consent
 * (DECISIONS #12, UAE-G356). Change it whenever that wording changes.
 */
export const NEWSLETTER_CONSENT_VERSION = "newsletter-consent-2026-12";

export function isNewsletterEmail(value: string): boolean {
  return EMAIL.test(value.trim());
}

/** What the backend answered: the market's rule, never whether the address was on the list. */
export type NewsletterOutcome = "SUBSCRIBED" | "CONFIRMATION_SENT";

/**
 * Why a sign-up did not go through: the confirmation email could not be sent (`unavailable`),
 * too many tries (`tooMany`), anything else (`failed`).
 */
export type NewsletterFailure = "unavailable" | "tooMany" | "failed";

export function newsletterFailure(error: unknown): NewsletterFailure {
  const status = error instanceof ApiClientError ? error.status : 0;
  if (status === 429) return "tooMany";
  if (status === 503) return "unavailable";
  return "failed";
}

/** The shop-copy key of each failure. */
export const NEWSLETTER_FAILURE_COPY = {
  unavailable: "newsletter.unavailable",
  tooMany: "newsletter.tooMany",
  failed: "newsletter.failed",
} as const satisfies Record<NewsletterFailure, string>;

export type NewsletterSignupOptions = {
  /** Which form (sent as the sign-up's source): footer, home. */
  source: string;
  /** The consent line as shown on the form, in the page's language (kept as evidence). */
  consentText: string;
  onSuccess?: (outcome: NewsletterOutcome, email: string) => void;
};

/**
 * Newsletter form state and the sign-up, shared by every brand's forms (UAE-G356): POST
 * /storefront/newsletter/subscribe with the market, the page language and the consent line
 * shown. `outcome` says what to tell the shopper: subscribed, or check your inbox (double
 * opt-in markets). A failure keeps the address so the shopper can try again.
 */
export function useNewsletterSignup({
  source,
  consentText,
  onSuccess,
}: NewsletterSignupOptions) {
  const [email, setEmail] = useState("");
  const [outcome, setOutcome] = useState<NewsletterOutcome | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<NewsletterFailure | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !email.trim()) return;
    if (!isNewsletterEmail(email)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setFailure(null);
    setBusy(true);
    const address = email.trim();
    try {
      const context = resolveStorefrontContext();
      const body: StoreSchema<"NewsletterSubscribeDto"> = {
        email: address,
        ...(context.zoneCode ? { zoneCode: context.zoneCode } : {}),
        ...(context.languageCode ? { language: context.languageCode } : {}),
        consentVersion: NEWSLETTER_CONSENT_VERSION,
        consentText,
        source,
      };
      const result = await apiPost<StoreSchema<"NewsletterSubscribeResultDto">>(
        "/storefront/newsletter/subscribe",
        body,
        { skipAuth: true },
      );
      const answered: NewsletterOutcome =
        result?.outcome === "CONFIRMATION_SENT"
          ? "CONFIRMATION_SENT"
          : "SUBSCRIBED";
      setOutcome(answered);
      onSuccess?.(answered, address);
    } catch (error) {
      setFailure(newsletterFailure(error));
    } finally {
      setBusy(false);
    }
  }

  return {
    email,
    setEmail: (value: string) => {
      setEmail(value);
      if (invalid) setInvalid(false);
      if (failure) setFailure(null);
    },
    /** Set once the sign-up went through. */
    outcome,
    submitted: outcome !== null,
    invalid,
    busy,
    failure,
    onSubmit,
    reset: () => {
      setEmail("");
      setOutcome(null);
      setFailure(null);
    },
  };
}
