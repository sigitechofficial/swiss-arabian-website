"use client";

import { MediaImage } from "@/components/ui/MediaImage";
import { useId, useState, type ReactNode } from "react";
import { CookieSettingsLink } from "@/components/layout/CookieSettingsLink";
import type { BrandSocialLink } from "@/lib/social/brandSocialLinks";
import { NEWSLETTER_FAILURE_COPY, useNewsletterSignup, type NewsletterOutcome } from "@/features/newsletter/hooks/useNewsletterSignup";
import { NewsletterResult } from "@/features/newsletter/components/NewsletterResult";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Button, Wrap } from "../../ui";
import { SapilLink } from "../shared/SapilLink";
import type { SapilLogo } from "./SapilHeader";
import type { FooterColumn } from "./shellData";
import { BusyLabel } from "@/components/ui/BusyContent";
import { FloatingButtonSpace } from "@/components/layout/FloatingButtonSpace";
import { appEnv } from "@/lib/config/runtime";
import { PaymentBadge } from "@/components/payments/PaymentBadge";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";
import { useSupportContact } from "@/features/support/hooks/useSupportContact";
import { useFooterContent } from "@/features/cms/hooks/useCmsGlobalRegion";
import { designPreviewAllowed } from "@/lib/site/pageDesigns.core";
import { SOCIETY_COLLECTION_SLUG } from "../../v2/collection/societyData";

export type SapilFooterViewProps = {
  logo: SapilLogo;
  columns: FooterColumn[];
  columnsLoading?: boolean;
  copyright: string;
  /** right side of the legal row (market + language pickers) */
  legalEnd?: ReactNode;
  /** The brand's social profiles (SEO Management → Brand identity, UAE-G456). */
  socialLinks?: BrandSocialLink[];
  /** The admin's footer newsletter copy (Website → Footer); empty: the built-in wording. */
  newsletterHeading?: string | null;
  newsletterPlaceholder?: string | null;
  newsletterButtonLabel?: string | null;
};

/**
 * The footer's newsletter, in its top row beside the logo as on Swiss Arabian (owner 2026-12-30): a short
 * title, the field and the one consent line the law asks for.
 */
function FooterNewsletter({
  heading,
  placeholder,
  buttonLabel,
}: {
  heading?: string | null;
  placeholder?: string | null;
  buttonLabel?: string | null;
}) {
  const t = useSapilCopy();
  const id = useId();
  const shop = useShopCopy();
  const consent = shop("newsletter.consent");
  const [result, setResult] = useState<{ outcome: NewsletterOutcome; email: string; round: number } | null>(null);
  const newsletter = useNewsletterSignup({
    source: "footer",
    consentText: consent,
    // The result popup says what happened (owner, 2026-12-21), the form is ready again.
    onSuccess: (outcome, email) => {
      setResult((previous) => ({ outcome, email, round: (previous?.round ?? 0) + 1 }));
      newsletter.reset();
    },
  });
  const error = newsletter.invalid
    ? t("shell.emailInvalid")
    : newsletter.failure
      ? shop(NEWSLETTER_FAILURE_COPY[newsletter.failure])
      : null;
  return (
    // The title on the field's line, level with the logo's middle (owner 2026-12-30); the consent line under the
    // field. Phones: stacked and centred.
    <section
      aria-labelledby={`${id}-h`}
      data-sapil-newsletter=""
      className="grid grid-cols-[auto_minmax(0,420px)] items-center gap-x-[20px] gap-y-[8px] w-full max-w-[640px] mx-auto max-749:grid-cols-1 max-749:text-center"
    >
      <div className="contents">
        {/* On every page, so not a heading tag (SEO audit p12); still one for screen readers. */}
        <p id={`${id}-h`} role="heading" aria-level={2} className="sapil-h text-[16px] font-[600] !leading-[1.2] whitespace-nowrap max-749:whitespace-normal">
          {heading || `${t("shell.newsTitle")} ${t("shell.newsAccent")}`}
        </p>
        <NewsletterResult
          // Result popup: a fixed overlay, so it takes no place in the row.
          key={result?.round ?? 0}
          outcome={result?.outcome ?? null}
          email={result?.email ?? ""}
          failureText={newsletter.failure ? shop(NEWSLETTER_FAILURE_COPY[newsletter.failure]) : null}
        />
        <form noValidate onSubmit={newsletter.onSubmit} aria-busy={newsletter.busy || undefined} className="flex gap-[8px] w-full max-749:max-w-[420px] max-749:mx-auto">
          <label className="sr-only" htmlFor={`${id}-email`}>
            {t("shell.email")}
          </label>
          <input
            id={`${id}-email`}
            type="email"
            name="email"
            autoComplete="email"
            required
            value={newsletter.email}
            onChange={(e) => newsletter.setEmail(e.target.value)}
            aria-invalid={newsletter.invalid || undefined}
            aria-describedby={error ? `${id}-err` : `${id}-consent`}
            placeholder={placeholder || t("shell.emailPlaceholder")}
            className="flex-1 min-w-0 h-[44px] rounded-full border border-sapil-line-2 bg-sapil-card px-[18px] text-[14px] focus:outline-none focus:border-sapil-ink placeholder:text-sapil-muted"
          />
          <Button aria-busy={Boolean(newsletter.busy) || undefined} type="submit" disabled={newsletter.busy} className="!h-[44px]">
            <BusyLabel busy={Boolean(newsletter.busy)} status={shop("newsletter.sending")}>{buttonLabel || t("shell.signUp")}</BusyLabel>
          </Button>
        </form>
        {error ? (
          <p id={`${id}-err`} role="alert" className="col-start-2 text-[13px] text-sapil-sale max-749:col-start-1">
            {error}
          </p>
        ) : null}
        <p id={`${id}-consent`} className="col-start-2 text-[12px] text-sapil-muted text-start max-749:col-start-1 max-749:text-center">
          {consent}
        </p>
      </div>
    </section>
  );
}

/**
 * The footer, laid out as Swiss Arabian's (owner 2026-12-30), in Sapil's black: the logo, the newsletter and
 * the brand's social profiles, the market's footer menu as columns with a "Help & contact" column from the support
 * contact (as Swiss Arabian), then one line with the copyright, cookie settings, the language and the payment
 * methods this market's checkout accepts.
 */
export function SapilFooterView({
  logo,
  columns,
  columnsLoading,
  copyright,
  legalEnd,
  socialLinks = [],
  newsletterHeading,
  newsletterPlaceholder,
  newsletterButtonLabel,
}: SapilFooterViewProps) {
  const t = useSapilCopy();
  const shop = useShopCopy();
  const id = useId();
  const cms = useFooterContent();
  const { paymentBadges, paymentBadgeNames } = useSiteIntegrations();
  const support = useSupportContact();
  const cols = columnsLoading && !columns.length ? [] : columns;
  const colTitle = "text-[14px] font-[600] text-sapil-ink mb-[8px]";
  const colLinks = "list-none flex flex-col gap-[4px] text-[14px] leading-[1.5] text-sapil-ink-2 [&_a:hover]:text-sapil-ink [&_a:hover]:underline";
  return (
    // Black, as on uae.sapil.com (owner 2026-12-30): theme.css turns Sapil's colours light inside
    // [data-sapil-footer], so every part of it (links, lines) follows without its own colours.
    <footer data-sapil-footer="" className="bg-black text-sapil-ink pt-[36px] pb-[20px]">
      <Wrap>
        {/* Top row as Swiss Arabian's: the logo, the newsletter in the middle, the social profiles. */}
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,640px)_minmax(0,1fr)] items-center gap-[28px] mb-[32px] max-900:grid-cols-1 max-900:justify-items-center max-900:gap-[24px]">
          <MediaImage src={logo.footerSrc ?? logo.src} alt={logo.alt} width={logo.width} height={logo.height} className="h-[84px] w-auto max-749:h-[72px]" />
          <FooterNewsletter heading={newsletterHeading} placeholder={newsletterPlaceholder} buttonLabel={newsletterButtonLabel} />
          {socialLinks.length ? (
            <ul aria-label={shop("followUs")} className="list-none flex flex-wrap gap-[10px] justify-self-end max-900:justify-self-center">
              {socialLinks.map((link) => (
                <li key={link.network}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={link.label}
                    className="grid place-items-center w-[40px] h-[40px] rounded-full border border-sapil-line-2 text-sapil-ink hover:border-sapil-ink [&_svg]:w-[18px] [&_svg]:h-[18px]"
                  >
                    {link.icon}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <span aria-hidden="true" className="max-900:hidden" />
          )}
        </div>
        <div className="grid grid-cols-4 gap-[24px] max-900:grid-cols-2 max-749:gap-x-[20px] max-749:gap-y-[24px]">
          {cols.map((col) => (
            <section key={col.id} aria-labelledby={`${id}-${col.id}`}>
              <p id={`${id}-${col.id}`} role="heading" aria-level={2} className={colTitle}>
                {col.heading || t("shell.moreLinks")}
              </p>
              <ul className={colLinks}>
                {col.links.map((l) => (
                  <li key={`${l.href}-${l.label}`}>
                    <SapilLink href={l.href}>{l.label}</SapilLink>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <section aria-labelledby={`${id}-help`}>
            <p id={`${id}-help`} role="heading" aria-level={2} className={colTitle}>
              {shop("nav.help")}
            </p>
            <ul className={colLinks}>
              {support?.whatsappUrl ? (
                <li>
                  <a href={support.whatsappUrl} target="_blank" rel="noopener noreferrer">
                    {shop("support.whatsapp")}
                  </a>
                </li>
              ) : null}
              {support?.phoneUrl ? (
                <li>
                  <a href={support.phoneUrl}>
                    {shop("support.call")} <bdi dir="ltr">{support.phone}</bdi>
                  </a>
                </li>
              ) : null}
              {support?.emailUrl ? (
                <li>
                  <a href={support.emailUrl}>{shop("support.email")}</a>
                </li>
              ) : null}
              <li>
                <SapilLink href="/contact">{shop("support.title")}</SapilLink>
              </li>
            </ul>
          </section>
        </div>
        <div className="flex items-center justify-center gap-x-[20px] gap-y-[10px] flex-wrap mt-[28px] pt-[16px] border-t border-sapil-line text-[13px] text-sapil-muted">
          <span>
            {copyright}
            <CookieSettingsLink className="ms-2 hover:text-sapil-ink before:me-2 before:inline-block before:content-['·']" />
          </span>
          {legalEnd}
          {/* What this market's checkout accepts, from its own payment setup (as Swiss Arabian). */}
          {cms.showPaymentBadges === false || paymentBadges.length === 0 ? null : (
            <ul className="list-none flex flex-wrap items-center gap-[6px]" aria-label={shop("footer.payments")}>
              {paymentBadges.map((code) => (
                <li key={code}>
                  <PaymentBadge code={code} name={paymentBadgeNames[code]} cashLabel={shop("payments.cod")} />
                </li>
              ))}
            </ul>
          )}
        </div>
        {designPreviewAllowed(appEnv()) ? (
          // The team's links to the v2 pages (Design 2) before a market switches them on: this computer and
          // the dev site only; those preview pages are not found everywhere else.
          <nav aria-label={t("shell.designPreviews")} className="flex flex-wrap justify-center gap-x-[16px] gap-y-[6px] mt-[12px] text-[13px] text-sapil-muted">
            <span>{t("shell.designPreviews")}:</span>
            <SapilLink href="/preview/design-2" className="underline underline-offset-2 hover:text-sapil-ink">
              {t("shell.previewHome")}
            </SapilLink>
            <SapilLink href={`/preview/design-2/collections/${SOCIETY_COLLECTION_SLUG}`} className="underline underline-offset-2 hover:text-sapil-ink">
              {t("shell.previewScentSociety")}
            </SapilLink>
          </nav>
        ) : null}
      </Wrap>
      <FloatingButtonSpace />
    </footer>
  );
}
