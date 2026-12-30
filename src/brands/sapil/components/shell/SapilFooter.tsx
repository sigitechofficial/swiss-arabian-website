"use client";

import { MediaImage } from "@/components/ui/MediaImage";
import { useId, useState, type ReactNode } from "react";
import { CookieSettingsLink } from "@/components/layout/CookieSettingsLink";
import type { BrandSocialLink } from "@/lib/social/brandSocialLinks";
import { NEWSLETTER_FAILURE_COPY, useNewsletterSignup, type NewsletterOutcome } from "@/features/newsletter/hooks/useNewsletterSignup";
import { NewsletterResult } from "@/features/newsletter/components/NewsletterResult";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Button, Serif, Wrap } from "../../ui";
import { SapilLink } from "../shared/SapilLink";
import type { SapilLogo } from "./SapilHeader";
import type { FooterColumn } from "./shellData";
import { BusyLabel } from "@/components/ui/BusyContent";
import { FloatingButtonSpace } from "@/components/layout/FloatingButtonSpace";
import { appEnv } from "@/lib/config/runtime";
import { designPreviewAllowed } from "@/lib/site/pageDesigns.core";
import { SOCIETY_COLLECTION_SLUG } from "../../v2/collection/societyData";

export type SapilFooterViewProps = {
  logo: SapilLogo;
  columns: FooterColumn[];
  columnsLoading?: boolean;
  newsletterHeading?: string | null;
  newsletterPlaceholder?: string | null;
  newsletterButtonLabel?: string | null;
  copyright: string;
  /** right side of the legal row (market + language pickers) */
  legalEnd?: ReactNode;
  /** The brand's social profiles (SEO Management → Brand identity, UAE-G456). */
  socialLinks?: BrandSocialLink[];
};

/** v9 `footer`: newsletter, link columns from the market's footer menu, legal row. */
export function SapilFooterView({
  logo,
  columns,
  columnsLoading,
  newsletterHeading,
  newsletterPlaceholder,
  newsletterButtonLabel,
  copyright,
  legalEnd,
  socialLinks = [],
}: SapilFooterViewProps) {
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
  const newsletterError = newsletter.invalid
    ? t("shell.emailInvalid")
    : newsletter.failure
      ? shop(NEWSLETTER_FAILURE_COPY[newsletter.failure])
      : null;
  const cols = columnsLoading && !columns.length ? [] : columns;
  const social = socialLinks;
  return (
    // Black, as on uae.sapil.com (owner 2026-12-30): theme.css turns Sapil's colours light inside
    // [data-sapil-footer], so every part of it (links, form, lines) follows without its own colours.
    <footer data-sapil-footer="" className="bg-black text-sapil-ink pt-[72px] pb-[40px]">
      <Wrap>
        <div
          className="grid gap-[40px] max-900:!grid-cols-2"
          style={{ gridTemplateColumns: `minmax(0,5fr) repeat(${Math.max(cols.length, 3)},minmax(0,2fr))` }}
        >
          <div className="max-900:col-span-full">
            <MediaImage src={logo.footerSrc ?? logo.src} alt={logo.alt} width={logo.width} height={logo.height} className="h-[56px] w-auto" />
            {/* On every page, so not a heading tag (SEO audit p12); still one for screen readers. */}
            <p role="heading" aria-level={2} className="sapil-h text-[24px] mt-[20px] mb-[10px]">
              {newsletterHeading || (
                <>
                  {t("shell.newsTitle")} <Serif>{t("shell.newsAccent")}</Serif>
                </>
              )}
            </p>
            <p className="text-sapil-ink-2 text-[14px] mb-[20px]">{t("shell.newsText")}</p>
            <NewsletterResult
              key={result?.round ?? 0}
              outcome={result?.outcome ?? null}
              email={result?.email ?? ""}
              failureText={newsletter.failure ? shop(NEWSLETTER_FAILURE_COPY[newsletter.failure]) : null}
            />
            <form
              noValidate
              onSubmit={newsletter.onSubmit}
              aria-busy={newsletter.busy || undefined}
              className="flex gap-[8px] max-w-[420px]"
            >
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
                aria-describedby={newsletterError ? `${id}-err` : `${id}-consent`}
                placeholder={newsletterPlaceholder || t("shell.emailPlaceholder")}
                className="flex-1 min-w-0 h-[48px] rounded-full border border-sapil-line-2 bg-sapil-card px-[20px] text-[14px] focus:outline-none focus:border-sapil-ink placeholder:text-[#757575]"
              />
              <Button aria-busy={Boolean(newsletter.busy) || undefined} type="submit" disabled={newsletter.busy}>
                <BusyLabel busy={Boolean(newsletter.busy)} status={shop("newsletter.sending")}>{newsletterButtonLabel || t("shell.signUp")}</BusyLabel>
              </Button>
            </form>
            {newsletterError ? (
              <p id={`${id}-err`} role="alert" className="text-[13px] text-sapil-sale mt-[8px]">
                {newsletterError}
              </p>
            ) : null}
            <p id={`${id}-consent`} className="text-[12px] text-sapil-muted mt-[8px] max-w-[420px]">
              {consent}
            </p>
            {social.length ? (
              <div className="mt-[28px]">
                <p id={`${id}-follow`} className="text-[13px] font-[500] tracking-[.12em] uppercase text-sapil-muted mb-[12px]">
                  {t("shell.followUs")}
                </p>
                <ul aria-labelledby={`${id}-follow`} className="list-none flex flex-wrap gap-[10px]">
                  {social.map((link) => (
                    <li key={link.network}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={link.label}
                        className="grid place-items-center w-[40px] h-[40px] rounded-full border border-sapil-line-2 text-sapil-ink hover:border-sapil-ink hover:text-sapil-accent [&_svg]:w-[18px] [&_svg]:h-[18px]"
                      >
                        {link.icon}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          {cols.map((col) => (
            <div key={col.id}>
              {col.heading ? (
                <h4 className="text-[13px] font-[500] tracking-[.12em] uppercase text-sapil-muted mb-[16px]">{col.heading}</h4>
              ) : (
                <h4 className="text-[13px] font-[500] tracking-[.12em] uppercase text-sapil-muted mb-[16px]">{t("shell.moreLinks")}</h4>
              )}
              <ul className="list-none flex flex-col gap-[10px] text-[14px]">
                {col.links.map((l) => (
                  <li key={`${l.href}-${l.label}`}>
                    <SapilLink href={l.href} className="hover:text-sapil-accent">
                      {l.label}
                    </SapilLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex justify-between items-center gap-[16px] flex-wrap mt-[56px] pt-[24px] border-t border-sapil-line text-[13px] text-sapil-muted">
          <span>
            {copyright}
            <CookieSettingsLink className="ms-2 hover:text-sapil-accent before:me-2 before:inline-block before:content-['·']" />
          </span>
          {legalEnd}
        </div>
        {designPreviewAllowed(appEnv()) ? (
          // The team's links to the v2 pages (Design 2) before a market switches them on: this computer and
          // the dev site only; those preview pages are not found everywhere else.
          <nav aria-label={t("shell.designPreviews")} className="flex flex-wrap gap-x-[16px] gap-y-[6px] mt-[12px] text-[13px] text-sapil-muted">
            <span>{t("shell.designPreviews")}:</span>
            <SapilLink href="/preview/design-2" className="underline underline-offset-2 hover:text-sapil-accent">
              {t("shell.previewHome")}
            </SapilLink>
            <SapilLink href={`/preview/design-2/collections/${SOCIETY_COLLECTION_SLUG}`} className="underline underline-offset-2 hover:text-sapil-accent">
              {t("shell.previewScentSociety")}
            </SapilLink>
          </nav>
        ) : null}
      </Wrap>
      <FloatingButtonSpace />
    </footer>
  );
}
