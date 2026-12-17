"use client";

import { NEWSLETTER_FAILURE_COPY, useNewsletterSignup } from "@/features/newsletter/hooks/useNewsletterSignup";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { CookieSettingsLink } from "@/components/layout/CookieSettingsLink";
import { FloatingButtonSpace } from "@/components/layout/FloatingButtonSpace";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { getBrand, localized } from "@/lib/brand";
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
  footerNewsletter,
  footerNewsletterInput,
  footerNewsletterRow,
  footerNewsletterSubmit,
  footerNewsletterTitle,
  footerPayments,
  footerSocial,
  pageContainer,
  payMark,
  payMarkAmex,
  payMarkApple,
  payMarkGpay,
  payMarkMc,
  payMarkVisa,
  siteFooter,
  socialLink,
  visuallyHidden,
} from "@/styles/siteChrome";
import { BusyLabel } from "@/components/ui/BusyContent";

type FooterLink = { label: string; href: string };
type FooterColumn = { id: string; heading: string; links: FooterLink[] };

/** The market's footer menu: each heading with links becomes a column. */
/**
 * Accessible names of the payment marks: the schemes' own trade names, shown exactly as they are
 * in every language (identifiers, never translated).
 */
const PAYMENT_MARK_NAMES = {
  amex: "American Express",
  applePay: "Apple Pay",
  googlePay: "Google Pay",
  mastercard: "Mastercard",
  visa: "Visa",
} as const;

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
  );
}

export function SiteFooter() {
  const copy = useShopCopy();
  const locale = useShopLocale();
  const { marketId } = useMarket();
  const { footerItems, isLoading } = useNavigation(marketId || undefined);
  const columns = footerColumns(footerItems);
  const cms = useFooterContent();
  // The brand's profiles from SEO Management → Brand identity (UAE-G456).
  const socialLinks = useBrandSocialLinks();
  // The market's customer-care channels (UAE-G832): WhatsApp, call, email, and the contact page.
  const support = useSupportContact();

  return (
    <footer className={siteFooter}>
      <div className={pageContainer}>
        <FooterNewsletter />

        <div className={footerCols}>
          {isLoading && columns.length === 0 ? (
            <section aria-busy="true" aria-label={copy("shop")}>
              <span className="mt-3 block h-24 w-28 animate-pulse bg-[var(--ink)]/10" />
            </section>
          ) : (
            columns.map((column) => (
              <section
                key={column.id}
                aria-labelledby={column.heading ? `fc-${column.id}` : undefined}
                aria-label={column.heading ? undefined : copy("moreLinks")}
              >
                {column.heading ? (
                  <p className={`${footerColTitle} ${footerColTitleCaps}`} id={`fc-${column.id}`}>
                    {column.heading}
                  </p>
                ) : null}
                <ul className={footerColLinks} role="list">
                  {column.links.map((link) => (
                    <li key={`${link.href}-${link.label}`}>
                      <FooterAnchor link={link} />
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}

          <section aria-labelledby="fc-help">
            <p className={`${footerColTitle} ${footerColTitleCaps}`} id="fc-help">
              {copy("nav.help")}
            </p>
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
          </section>

          {socialLinks.length ? (
            <section aria-labelledby="fc-follow">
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
          </p>
          {cms.showPaymentBadges === false ? null : (
          // Each mark is drawn left to right in every language (UAE-G874: its text came out
          // reordered on Arabic pages); the row keeps the page's order.
          <ul className={footerPayments} aria-label={copy("footer.payments")}>
            <li>
              <span className={`${payMark} ${payMarkAmex}`} dir="ltr" role="img" aria-label={PAYMENT_MARK_NAMES.amex}>
                AMEX
              </span>
            </li>
            <li>
              <span className={`${payMark} ${payMarkApple}`} dir="ltr" role="img" aria-label={PAYMENT_MARK_NAMES.applePay}>
                <svg viewBox="0 0 40 16" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M8.1 3.5c.5-.6.9-1.5.8-2.4-.8 0-1.7.5-2.2 1.2-.5.6-.9 1.5-.8 2.3.9.1 1.7-.4 2.2-1.1zM10.4 4.7c-1.2 0-2.1.7-2.7.7s-1.4-.7-2.4-.7c-1.2 0-2.4.7-3 1.8-1.3 2.2-.3 5.5.9 7.3.6.9 1.3 1.8 2.2 1.8s1.2-.6 2.3-.6 1.4.6 2.3.6 1.5-.9 2.1-1.8c.7-1 1-1.9 1-2 0 0-1.9-.7-1.9-2.8 0-1.8 1.4-2.5 1.5-2.6-.9-1.3-2.2-1.3-2.6-1.3z"
                  />
                  <text x="16" y="12.2" fill="currentColor" fontSize="8.5" fontWeight="600" fontFamily="Arial, sans-serif">
                    Pay
                  </text>
                </svg>
              </span>
            </li>
            <li>
              <span className={`${payMark} ${payMarkGpay}`} dir="ltr" role="img" aria-label={PAYMENT_MARK_NAMES.googlePay}>
                <svg viewBox="0 0 48 16" aria-hidden="true">
                  <text x="0" y="12.4" fontSize="9" fontWeight="700" fontFamily="Arial, sans-serif">
                    <tspan fill="#4285F4">G</tspan>
                    <tspan fill="#EA4335">o</tspan>
                    <tspan fill="#FBBC05">o</tspan>
                    <tspan fill="#4285F4">g</tspan>
                    <tspan fill="#34A853">l</tspan>
                    <tspan fill="#EA4335">e</tspan>
                    <tspan fill="#5F6368"> Pay</tspan>
                  </text>
                </svg>
              </span>
            </li>
            <li>
              <span className={`${payMark} ${payMarkMc}`} dir="ltr" role="img" aria-label={PAYMENT_MARK_NAMES.mastercard}>
                <svg viewBox="0 0 32 20" aria-hidden="true">
                  <circle cx="12.5" cy="10" r="7.2" fill="#eb001b" />
                  <circle cx="19.5" cy="10" r="7.2" fill="#f79e1b" />
                  <path
                    fill="#ff5f00"
                    d="M16 4.8a7.2 7.2 0 0 1 0 10.4 7.2 7.2 0 0 1 0-10.4z"
                  />
                </svg>
              </span>
            </li>
            <li>
              <span className={`${payMark} ${payMarkVisa}`} dir="ltr" role="img" aria-label={PAYMENT_MARK_NAMES.visa}>
                VISA
              </span>
            </li>
          </ul>
          )}
        </div>
      </div>
      <FloatingButtonSpace />
    </footer>
  );
}
