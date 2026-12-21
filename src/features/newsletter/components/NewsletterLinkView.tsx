"use client";

import type { ReactNode } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  NEWSLETTER_FAILURE_COPY,
  useNewsletterSignup,
} from "../hooks/useNewsletterSignup";
import {
  useNewsletterLink,
  type NewsletterLinkKind,
  type NewsletterLinkStatus,
} from "../hooks/useNewsletterLink";
import { newsletterLinkCopy } from "../newsletterLinkCopy";
import {
  nlActions,
  nlBack,
  nlBody,
  nlCard,
  nlCopy,
  nlEyebrow,
  nlField,
  nlForm,
  nlIconBadge,
  nlInput,
  nlMain,
  nlMedia,
  nlMediaImage,
  nlMediaShade,
  nlNote,
  nlPerk,
  nlPerkIcon,
  nlPerks,
  nlPrimary,
  nlProblemBadge,
  nlQuiet,
  nlSecondary,
  nlSpinner,
  nlStage,
  nlTickCircle,
  nlTickPath,
  nlTitle,
} from "@/styles/newsletterChrome";

/** The house photo beside the card: two bottles on warm stone (also on the sign-in page). */
const PHOTO = "/assets/auth/brand-slide-4.png";

/**
 * Swiss Arabian's newsletter confirm / unsubscribe page (logic: useNewsletterLink, every brand).
 * Confirming is a small welcome (owner 2026-12-21): what The List brings, one button, and a tick
 * when it is done. A link that has expired or is not valid asks for the address and sends a new
 * one on the spot. Nothing is sent on page load: mail scanners open links (UAE-G356).
 */
export function NewsletterLinkView({ kind }: { kind: NewsletterLinkKind }) {
  const { status, act } = useNewsletterLink(kind);
  const confirm = kind === "confirm";
  // One key per stage, so each stage rises into place when it replaces the last.
  const stage = status === "done" ? "done" : status === "expired" || status === "failed" ? "problem" : "ask";

  return (
    <main className={nlMain}>
      <div className={nlCard}>
        <div className={nlMedia} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed house photo, decorative */}
          <img className={nlMediaImage} src={PHOTO} alt="" width={720} height={720} />
          <span className={nlMediaShade} />
        </div>
        <section className={nlCopy} aria-live="polite">
          <div key={stage} className={nlStage}>
            {stage === "done" ? (
              <Done confirm={confirm} />
            ) : stage === "problem" ? (
              <Problem kind={kind} status={status} />
            ) : (
              <Ask kind={kind} status={status} act={act} />
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

/** Before the button is pressed (and again after an error on our side). */
function Ask({
  kind,
  status,
  act,
}: {
  kind: NewsletterLinkKind;
  status: NewsletterLinkStatus;
  act: () => Promise<void>;
}) {
  const copy = useShopCopy();
  const words = newsletterLinkCopy(kind, status);
  const confirm = kind === "confirm";
  const working = status === "working";
  return (
    <>
      {confirm ? <p className={nlEyebrow}>{copy("newsletter.eyebrow")}</p> : null}
      <h1 className={nlTitle}>{copy(words.title)}</h1>
      <p className={nlBody}>{copy(words.body)}</p>
      {confirm ? (
        <ul className={nlPerks}>
          <Perk icon={<SparkIcon />}>{copy("newsletterConfirmPerkLaunches")}</Perk>
          <Perk icon={<BottleIcon />}>{copy("newsletterConfirmPerkEditions")}</Perk>
          <Perk icon={<GiftIcon />}>{copy("newsletterConfirmPerkOffers")}</Perk>
        </ul>
      ) : null}
      {words.result ? (
        <p role="alert" className={nlNote}>
          {copy(words.result)}
        </p>
      ) : null}
      <div className={nlActions}>
        <button
          type="button"
          onClick={() => void act()}
          disabled={working}
          aria-busy={working || undefined}
          className={confirm ? nlPrimary : nlSecondary}
        >
          {working ? <span className={nlSpinner} aria-hidden="true" /> : null}
          {copy(words.action)}
        </button>
      </div>
      {confirm ? <p className={nlNote}>{copy("newsletterConfirmNote")}</p> : null}
      <LocaleLink href="/" className={nlBack}>
        {copy("unsubscribeBack")}
      </LocaleLink>
    </>
  );
}

/** After the button: welcome to The List, or the unsubscribe done. */
function Done({ confirm }: { confirm: boolean }) {
  const copy = useShopCopy();
  const words = newsletterLinkCopy(confirm ? "confirm" : "unsubscribe", "done");
  return (
    <>
      <span className={nlIconBadge} aria-hidden="true">
        <svg viewBox="0 0 52 52" className="size-full">
          <circle className={nlTickCircle} cx="26" cy="26" r="24" fill="none" />
          <path className={nlTickPath} fill="none" d="M15 27l7 7 15-16" />
        </svg>
      </span>
      {confirm ? <p className={nlEyebrow}>{copy("newsletter.eyebrow")}</p> : null}
      <h1 className={nlTitle}>{copy(confirm ? "newsletterConfirmDoneTitle" : words.title)}</h1>
      <p role="status" className={nlBody}>
        {copy(words.result ?? words.body)}
      </p>
      {confirm ? <p className={nlQuiet}>{copy("newsletterConfirmDoneNext")}</p> : null}
      <div className={nlActions}>
        {confirm ? (
          <LocaleLink href="/collections/new-launches" className={nlPrimary}>
            {copy("newsletterConfirmShopNew")}
            <ArrowIcon />
          </LocaleLink>
        ) : null}
        <LocaleLink href="/" className={confirm ? nlSecondary : nlPrimary}>
          {copy("unsubscribeBack")}
        </LocaleLink>
      </div>
    </>
  );
}

/** The link has expired or is not valid. A confirm link asks for the address and sends a new one. */
function Problem({ kind, status }: { kind: NewsletterLinkKind; status: NewsletterLinkStatus }) {
  const copy = useShopCopy();
  const words = newsletterLinkCopy(kind, status);
  const confirm = kind === "confirm";
  return (
    <>
      <span className={nlProblemBadge} aria-hidden="true">
        <MailIcon />
      </span>
      <h1 className={nlTitle}>{copy(confirm ? "newsletterConfirmProblemTitle" : words.title)}</h1>
      <p role="alert" className={nlBody}>
        {copy(words.result ?? words.body)}
      </p>
      {confirm ? <NewLink /> : null}
      <LocaleLink href="/" className={nlBack}>
        {copy("unsubscribeBack")}
      </LocaleLink>
    </>
  );
}

/** "Send me a new link": the newsletter sign-up, right here (same request and consent as the footer). */
function NewLink() {
  const copy = useShopCopy();
  const consent = copy("newsletter.consent");
  const signup = useNewsletterSignup({ source: "confirm-page", consentText: consent });
  const errorKey = signup.invalid
    ? ("newsletter.invalid" as const)
    : signup.failure
      ? NEWSLETTER_FAILURE_COPY[signup.failure]
      : null;
  if (signup.outcome) {
    return (
      <p role="status" className={nlQuiet}>
        {signup.outcome === "CONFIRMATION_SENT" ? copy("newsletter.checkInbox") : copy("newsletter.thanks")}
      </p>
    );
  }
  return (
    <form className={nlForm} onSubmit={signup.onSubmit} noValidate aria-busy={signup.busy || undefined}>
      <label className={nlField}>
        <span>{copy("newsletter.email")}</span>
        <input
          className={nlInput}
          name="email"
          type="email"
          autoComplete="email"
          required
          value={signup.email}
          onChange={(event) => signup.setEmail(event.target.value)}
          aria-invalid={signup.invalid || undefined}
          aria-describedby={errorKey ? "newsletter-link-error" : "newsletter-link-consent"}
        />
      </label>
      {errorKey ? (
        <p id="newsletter-link-error" role="alert" className={nlNote}>
          {copy(errorKey)}
        </p>
      ) : null}
      <button type="submit" className={nlPrimary} disabled={signup.busy} aria-busy={signup.busy || undefined}>
        {signup.busy ? <span className={nlSpinner} aria-hidden="true" /> : null}
        {copy(signup.busy ? "newsletter.sending" : "newsletterConfirmResend")}
      </button>
      <p id="newsletter-link-consent" className={nlNote}>
        {consent}
      </p>
    </form>
  );
}

function Perk({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className={nlPerk}>
      <span className={nlPerkIcon} aria-hidden="true">
        {icon}
      </span>
      <span>{children}</span>
    </li>
  );
}

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" {...stroke}>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18" />
    </svg>
  );
}

function BottleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" {...stroke}>
      <path d="M10 3h4v3h-4zM9 6h6l1 3v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9z" />
      <path d="M9 13h6" />
    </svg>
  );
}

function GiftIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" {...stroke}>
      <path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13" />
      <path d="M12 7c-1.5-3-5-3-5-1s3 1 5 1c2 0 5 1 5-1s-3.5-2-5 1z" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" {...stroke}>
      <path d="M3 6h18v12H3z" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 rtl:-scale-x-100" {...stroke} aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
