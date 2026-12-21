"use client";

import { useState } from "react";
import { ContentModal } from "@/components/ui/ContentModal";
import { useFailureToast } from "@/components/ui/Toaster";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { NewsletterOutcome } from "../hooks/useNewsletterSignup";

/**
 * What a newsletter sign-up did, said where the shopper is looking (owner, 2026-12-21: the only
 * answer was one small line in the footer, easy to miss, so it was unclear what had happened).
 * - Signed up: the site's content modal says so, with the address it went to; for a double
 *   opt-in market, that the email's link still has to be opened. The form's own line stays.
 * - Not signed up: the site's failure toast, as for any failed action; the line under the field
 *   stays (inline).
 */
export function NewsletterResult({
  outcome,
  email,
  failureText,
}: {
  outcome: NewsletterOutcome | null;
  email: string;
  failureText: string | null;
}) {
  const t = useShopCopy();
  // Open once a sign-up has gone through, until the shopper closes it.
  const [closed, setClosed] = useState(false);
  const open = outcome != null && !closed;
  useFailureToast(failureText, { inline: true });

  if (!outcome) return null;
  const confirm = outcome === "CONFIRMATION_SENT";
  return (
    <ContentModal
      open={open}
      onClose={() => setClosed(true)}
      title={confirm ? t("newsletter.resultConfirmTitle") : t("newsletter.resultDoneTitle")}
      size="sm"
      closeLabel={t("stockAlert.close")}
    >
      <p className="m-0 text-body leading-relaxed">
        {confirm
          ? t("newsletter.resultConfirmBody", { email: email.trim() })
          : t("newsletter.resultDoneBody", { email: email.trim() })}
      </p>
      <button
        type="button"
        className="mt-6 h-12 w-full cursor-pointer rounded-[var(--brand-button-radius)] border-0 bg-[var(--brand-accent)] text-label font-semibold tracking-[0.08em] text-[var(--brand-on-accent)] uppercase"
        onClick={() => setClosed(true)}
      >
        {t("newsletter.resultOk")}
      </button>
    </ContentModal>
  );
}
