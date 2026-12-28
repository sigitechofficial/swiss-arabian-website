"use client";

import { NEWSLETTER_FAILURE_COPY, useNewsletterSignup } from "@/features/newsletter/hooks/useNewsletterSignup";
import { NewsletterResult } from "@/features/newsletter/components/NewsletterResult";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { CookieSettingsLink } from "@/components/layout/CookieSettingsLink";
import { CardDesignsLink } from "@/features/landing-pages/card-designs/CardDesignsLink";
import { SubscriptionDesignsLink } from "@/features/landing-pages/subscription-designs/SubscriptionDesignsLink";
import { FooterSection } from "@/components/layout/FooterSection";
import { FloatingButtonSpace } from "@/components/layout/FloatingButtonSpace";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { brandDisplayName, getBrand, localized } from "@/lib/brand";
import { useStorefrontLogo } from "@/lib/storefront/StorefrontHostProvider";
import { MediaImage } from "@/components/ui/MediaImage";
import { useNavigation } from "@/features/navigation";
import type { NavItem } from "@/features/navigation/types/navigation";
import { useMarket } from "@/providers/MarketProvider";
import { useBrandSocialLinks } from "@/lib/social/brandSocialLinks";
import { useFooterContent } from "@/features/cms/hooks/useCmsGlobalRegion";
import { useSupportContact } from "@/features/support/hooks/useSupportContact";
import {
  footerColLinks,
  footerColTitle,
  footerColTitleCaps,
  footerCols,
  footerLegal,
  footerLogo,
  footerNewsletter,
  footerNewsletterInput,
  footerNewsletterRow,
  footerNewsletterSubmit,
  footerNewsletterTitle,
  footerPayments,
  footerSocial,
  footerTop,
  pageContainer,
  siteFooter,
  socialLink,
  visuallyHidden,
} from "@/styles/siteChrome";
import { PaymentBadge } from "@/components/payments/PaymentBadge";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";
import { BusyLabel } from "@/components/ui/BusyContent";

type FooterLink = { label: string; href: string };
type FooterColumn = { id: string; heading: string; links: FooterLink[] };

/** The market's footer menu: each heading with links becomes a column. */
export function footerColumns(items: readonly NavItem[]): FooterColumn[] {
  const columns: FooterColumn[] = [];
  const loose: FooterLink[] = [];
  for (const item of items) {
    const links = (item.children ?? []).flatMap((child) =>
      child.href ? [{ label: child.label, href: child.href }] : [],
    );
    if (links.length) {
      columns.push({ id: item.id, heading: item.label, links });
    } else if (item.href) {
      loose.push({ label: item.label, href: item.href });
    }
  }
  if (loose.length) columns.push({ id: "links", heading: "", links: loose });
  return columns;
}

/**
 * The footer's copyright line: the market's own text from the admin, else "Copyright © {year}
 * {brand}" with this website's brand (UAE-G713). It used to fall back to a fixed
 * "Copyright © 2026 Swiss Arabian Global" on every market and every year.
 */
export function footerCopyright(
  cmsText: string | null | undefined,
  copy: ReturnType<typeof useShopCopy>,
  values: { year: number; brand: string },
): string {
  return cmsText?.trim() || copy("footer.copyrightNotice", values);
}

function isExternal(href: string) {
  return /^https?:\/\//i.test(href);
}

function FooterAnchor({ link }: { link: FooterLink }) {
  return isExternal(link.href) ? (
    <a href={link.href} target="_blank" rel="noopener noreferrer">
      {link.label}
    </a>
  ) : (
    <LocaleLink href={link.href}>{link.label}</LocaleLink>
  );
}

function FooterLinks({ links }: { links: FooterLink[] }) {
  return (
    <ul className={footerColLinks} role="list">
      {links.map((link) => (
        <li key={`${link.href}-${link.label}`}>
          <FooterAnchor link={link} />
        </li>
      ))}
    </ul>
  );
}

/** The footer's newsletter sign-up (UAE-G356): the shared sign-up, with its consent line. */
function FooterNewsletter() {
  const copy = useShopCopy();
  const cms = useFooterContent();
  const consent = copy("newsletter.consent");
  const signup = useNewsletterSignup({ source: "footer", consentText: consent });
  const errorKey = signup.invalid
    ? ("newsletter.invalid" as const)
    : signup.failure
      ? NEWSLETTER_FAILURE_COPY[signup.failure]
      : null;
  return (
    <>
    <NewsletterResult
      outcome={signup.outcome}
      email={signup.email}
      failureText={signup.failure ? copy(NEWSLETTER_FAILURE_COPY[signup.failure]) : null}
    />
    <form className={footerNewsletter} onSubmit={signup.onSubmit} noValidate aria-busy={signup.busy || undefined}>
      <p className={footerNewsletterTitle}>{cms.newsletterHeading?.trim() || copy("newsletter")}</p>
      {signup.outcome ? (
        <p role="status">
          {signup.outcome === "CONFIRMATION_SENT" ? copy("newsletter.checkInbox") : copy("newsletter.thanks")}
        </p>
      ) : (
        <>
          <div className={footerNewsletterRow}>
            <label className={visuallyHidden} htmlFor="footer-email">
              {copy("email")}
            </label>
            <input
              className={footerNewsletterInput}
              id="footer-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder={cms.newsletterPlaceholder?.trim() || copy("email")}
              required
              value={signup.email}
              onChange={(event) => signup.setEmail(event.target.value)}
              aria-invalid={signup.invalid || undefined}
              aria-describedby={errorKey ? "footer-email-error" : "footer-email-consent"}
            />
            <button aria-busy={Boolean(signup.busy) || undefined} className={footerNewsletterSubmit} type="submit" disabled={signup.busy}>
              <BusyLabel busy={Boolean(signup.busy)} status={copy("newsletter.sending")}>{cms.newsletterButtonLabel?.trim() || copy("signUp")}</BusyLabel>
            </button>
          </div>
          {errorKey ? (
            <p id="footer-email-error" role="alert" className="text-label font-semibold text-white">
              {copy(errorKey)}
            </p>
          ) : null}
          <p id="footer-email-consent" className="max-w-md text-caption text-white/80">
            {consent}
          </p>
        </>
      )}
    </form>
    </>
  );
}

/** The brand's light logo, linking home like the header's (owner, 2026-12-26). */
export function FooterLogo() {
  const copy = useShopCopy();
  const locale = useShopLocale();
  const logo = useStorefrontLogo();
  if (!logo.footerSrc) return null;
  return (
    <LocaleLink
      className={footerLogo}
      href="/"
      aria-label={copy("auth.homeAria", { brand: brandDisplayName(locale) })}
    >
      <MediaImage src={logo.footerSrc} alt={logo.alt} width={184} height={92} />
    </LocaleLink>
  );
}

export function SiteFooter() {
  const copy = useShopCopy();
  const locale = useShopLocale();
  const { marketId } = useMarket();
  const { footerItems, isLoading } = useNavigation(marketId || undefined);
  const columns = footerColumns(footerItems);
  const cms = useFooterContent();
  const { paymentBadges, paymentBadgeNames } = useSiteIntegrations();
  // The brand's profiles from SEO Management → Brand identity (UAE-G456).
  const socialLinks = useBrandSocialLinks();
  // The market's customer-care channels (UAE-G832): WhatsApp, call, email, and the contact page.
  const support = useSupportContact();

  return (
    <footer className={siteFooter}>
      <div className={pageContainer}>
        <div className={footerTop}>
          <FooterLogo />
          <div className="min-[1024px]:col-start-2">
            <FooterNewsletter />
          </div>
        </div>

        <div className={footerCols}>
          {isLoading && columns.length === 0 ? (
            <section aria-busy="true" aria-label={copy("shop")}>
              <span className="mt-3 block h-24 w-28 loading-shape" />
            </section>
          ) : (
            columns.map((column) =>
              column.heading ? (
                <FooterSection key={column.id} heading={column.heading}>
                  <FooterLinks links={column.links} />
                </FooterSection>
              ) : (
                <section key={column.id} aria-label={copy("moreLinks")}>
                  <FooterLinks links={column.links} />
                </section>
              ),
            )
          )}

          <FooterSection heading={copy("nav.help")}>
            <ul className={footerColLinks} role="list">
              {support?.whatsappUrl ? (
                <li>
                  <a href={support.whatsappUrl} target="_blank" rel="noopener noreferrer">
                    {copy("support.whatsapp")}
                  </a>
                </li>
              ) : null}
              {support?.phoneUrl ? (
                <li>
                  <a href={support.phoneUrl}>
                    {copy("support.call")} <bdi dir="ltr">{support.phone}</bdi>
                  </a>
                </li>
              ) : null}
              {support?.emailUrl ? (
                <li>
                  <a href={support.emailUrl}>{copy("support.email")}</a>
                </li>
              ) : null}
              <li>
                <LocaleLink href="/contact">{copy("support.title")}</LocaleLink>
              </li>
            </ul>
          </FooterSection>

          {socialLinks.length ? (
            <section aria-labelledby="fc-follow" className="max-[767px]:pt-6">
              <p className={`${footerColTitle} ${footerColTitleCaps}`} id="fc-follow">
                {copy("followUs")}
              </p>
              <ul className={footerSocial} role="list">
                {socialLinks.map((link) => (
                  <li key={link.network}>
                    <a
                      className={socialLink}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={link.label}
                    >
                      {link.icon}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <div className={footerLegal}>
          <p>
            {footerCopyright(cms.copyrightText, copy, {
              year: new Date().getFullYear(),
              brand: localized(getBrand().name, locale),
            })}
            <CookieSettingsLink className="ms-2 before:me-2 before:content-['·'] before:no-underline before:inline-block" />
            <CardDesignsLink className="ms-2 before:me-2 before:content-['·'] before:no-underline before:inline-block" />
            <SubscriptionDesignsLink className="ms-2 before:me-2 before:content-['·'] before:no-underline before:inline-block" />
          </p>
          {/* What this market's checkout accepts, from its own payment setup (owner, 2026-12-17: the
              same five showed in every country). Nothing known: no row. */}
          {cms.showPaymentBadges === false || paymentBadges.length === 0 ? null : (
            <ul className={footerPayments} aria-label={copy("footer.payments")}>
              {paymentBadges.map((code) => (
                <li key={code}>
                  <PaymentBadge code={code} name={paymentBadgeNames[code]} cashLabel={copy("payments.cod")} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <FloatingButtonSpace />
    </footer>
  );
}
