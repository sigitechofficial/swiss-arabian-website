"use client";

import { NewsletterResult } from "@/features/newsletter/components/NewsletterResult";
import { homeTone } from "@/styles/landingChrome";
import { contentOr } from "@/lib/i18n/ContentLanguage";
import { NEWSLETTER_FAILURE_COPY, useNewsletterSignup } from "@/features/newsletter/hooks/useNewsletterSignup";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { BusyLabel } from "@/components/ui/BusyContent";

export type NewsletterSectionProps = {
  eyebrow?: string | null;
  heading?: string | null;
  description?: string | null;
  placeholder?: string | null;
  buttonLabel?: string | null;
  successMessage?: string | null;
};

/** The home page's newsletter sign-up (UAE-G356). */
export function NewsletterSection({
  eyebrow: eyebrowProp,
  heading: headingProp,
  description: descriptionProp,
  placeholder = "your@email.com",
  buttonLabel: buttonProp,
  successMessage: successProp,
}: NewsletterSectionProps = {}) {
  const t = useShopCopy();
  // Not set by the CMS (undefined): the house wording in the page's language.
  const eyebrow = eyebrowProp === undefined ? t("newsletter.eyebrow") : eyebrowProp;
  const heading = headingProp === undefined ? t("newsletter.heading") : headingProp;
  const description = descriptionProp === undefined ? t("newsletter.description") : descriptionProp;
  const buttonLabel = buttonProp === undefined ? t("newsletter.signUp") : buttonProp;
  const successMessage = successProp === undefined ? t("newsletter.thanks") : successProp;
  const consent = t("newsletter.consent");
  // The sign-up (market, language, consent line) lives in the shared hook.
  const { email, setEmail, outcome, invalid, busy, failure, onSubmit } = useNewsletterSignup({
    source: "home",
    consentText: consent,
  });
  const errorKey = invalid ? ("newsletter.invalid" as const) : failure ? NEWSLETTER_FAILURE_COPY[failure] : null;

  return (
    <section
      className={`${homeTone} py-20 text-center dark:bg-section-soft`}
      aria-label={t("newsletter.label")}
    >
      <NewsletterResult
        outcome={outcome}
        email={email}
        failureText={failure ? t(NEWSLETTER_FAILURE_COPY[failure]) : null}
      />
      <div className="mx-auto max-w-xl px-4 sm:px-6">
        {eyebrow ? (
          <p className="text-caption font-semibold capitalize tracking-[0.3em] text-gold-text">
            {contentOr(eyebrowProp, eyebrow)}
          </p>
        ) : null}
        <h2 className="mt-3 font-sans text-3xl font-medium tracking-tight text-sa-primary lg:text-4xl">
          {contentOr(headingProp, heading)}
        </h2>
        {description ? (
          <p className="mx-auto mt-3 max-w-md text-body-sm leading-relaxed text-sa-muted">
            {contentOr(descriptionProp, description)}
          </p>
        ) : null}
        {outcome ? (
          <p className="mt-7 text-body-sm font-medium text-sa-primary" role="status">
            {outcome === "CONFIRMATION_SENT" ? t("newsletter.checkInbox") : successMessage}
          </p>
        ) : (
          <>
            <form
              noValidate
              className="mx-auto mt-7 flex max-w-md overflow-hidden border border-bone bg-surface"
              onSubmit={onSubmit}
              aria-busy={busy || undefined}
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={placeholder || "your@email.com"}
                aria-label={t("newsletter.email")}
                aria-invalid={invalid || undefined}
                aria-describedby={errorKey ? "newsletter-section-error" : "newsletter-section-consent"}
                className="min-w-0 flex-1 bg-transparent px-5 py-3 text-body-sm text-sa-primary outline-none placeholder:text-sa-muted"
              />
              <button
                aria-busy={Boolean(busy) || undefined}
                type="submit"
                disabled={busy}
                className="shrink-0 bg-inverse px-7 text-label font-semibold text-cream transition-colors hover:opacity-90 disabled:opacity-60"
              >
                <BusyLabel busy={Boolean(busy)} status={t("newsletter.sending")}>{buttonLabel || t("newsletter.signUp")}</BusyLabel>
              </button>
            </form>
            {errorKey ? (
              <p id="newsletter-section-error" role="alert" className="mt-3 text-label text-red-700 dark:text-red-300">
                {t(errorKey)}
              </p>
            ) : null}
            <p id="newsletter-section-consent" className="mx-auto mt-3 max-w-md text-caption leading-relaxed text-sa-muted">
              {consent}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
