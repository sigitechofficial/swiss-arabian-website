import type { ReactNode } from "react";
import type { SupportContact } from "@/features/support/api/supportContact.service";
import { contactSections } from "@/features/support/utils/contactSections";
import { sanitizePageHtml } from "@/lib/html/sanitizePageHtml";
import type { Translator } from "@/lib/i18n/messages";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { V2ShopFrame } from "./V2ShopFrame";

const Icon = {
  whatsapp: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M4 20l1.2-3.6A8 8 0 1 1 8 19.2L4 20Z" /><path d="M9 9.5c.4 2 2.5 4.2 4.6 4.6l1.1-1.1 1.8.8-.3 1.4c-3.5.4-7.2-3.3-6.9-6.8L10.7 8l.8 1.8-1.1 1.1" /></svg>
  ),
  call: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5L16 14l4 1.5V19a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1Z" /></svg>
  ),
  email: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="1" /><path d="m4 6 8 7 8-7" /></svg>
  ),
  address: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
  ),
};

/**
 * Sapil v2 Contact us (Website → Page designs → Contact → Design 2; owner 2026-12-30): the market's customer care
 * (Settings → customer care: WhatsApp, phone, email, hours, head office) as the landing's ruled frames, then the
 * market's own contact page text (Pages & policies). Same data as Design 1, nothing typed here; shared wording.
 */
export function ContactV2Page({
  t,
  contact,
  bodyHtml,
  form,
}: {
  t: Translator;
  contact: SupportContact | null;
  bodyHtml?: string | null;
  /** "Contact us", or the form staff put on the contact page. */
  form?: ReactNode;
}) {
  // Customer care that holds every detail already says what the page text repeats (as Design 2 for Swiss Arabian).
  const careComplete = Boolean(contact?.email && (contact.whatsapp || contact.phone) && contact.address);
  const clean = careComplete ? null : sanitizePageHtml(bodyHtml, { demoteH1: true });
  const body = clean ? contactSections(clean) : null;
  const channels = [
    contact?.whatsappUrl && contact.whatsapp ? { key: "whatsapp", title: t("support.whatsapp"), value: contact.whatsapp, href: contact.whatsappUrl, external: true } : null,
    contact?.phoneUrl && contact.phone ? { key: "call", title: t("support.call"), value: contact.phone, href: contact.phoneUrl, external: false } : null,
    contact?.emailUrl && contact.email ? { key: "email", title: t("support.email"), value: contact.email, href: contact.emailUrl, external: false } : null,
  ].filter((c): c is NonNullable<typeof c> => c != null);
  // No channels in the settings, but the page text gives a phone or email: no "details are being updated" line
  // above the details themselves (as Design 1, SapilContactRoute).
  const textReaches = Boolean(body && /href="(?:mailto:|tel:)/i.test(body));
  return (
    <V2ShopFrame>
      <div className="v2-wrap">
        <ol className="v2-crumbs">
          <li>
            <LocaleLink href="/">{t("home")}</LocaleLink>
          </li>
          <li aria-current="page">{t("contact")}</li>
        </ol>
      </div>
      <section className="v2-band v2-ctr v2-cl-head v2-ct-head">
        <h1 className="v2-h1 v2-rv">{t("contact")}</h1>
        <p className="v2-sub v2-rv v2-ct-intro">{t("support.intro")}</p>
      </section>
      <div className="v2-wrap v2-ct">
        <h2 className="v2-lab v2-ct-lab">{t("support.channels")}</h2>
        {channels.length || contact?.address ? (
          <ul className="v2-ct-grid">
            {channels.map((c) => (
              <li key={c.key}>
                <a className="v2-ct-card" href={c.href} {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  <span className="ic">{Icon[c.key as keyof typeof Icon]}</span>
                  <span className="tt">{c.title}</span>
                  {/* Numbers and addresses exactly as stored, left to right. */}
                  <bdi className="vv">{c.value}</bdi>
                </a>
              </li>
            ))}
            {contact?.address ? (
              <li>
                <div className="v2-ct-card">
                  <span className="ic">{Icon.address}</span>
                  <span className="tt">{t("designPages.headOffice")}</span>
                  <span className="vv addr">{contact.address}</span>
                </div>
              </li>
            ) : null}
          </ul>
        ) : textReaches ? null : (
          <p className="v2-ct-none">{t("support.none")}</p>
        )}
        {contact?.hours ? <p className="v2-ct-hours">{t("support.hours", { hours: contact.hours })}</p> : null}
        <div className="v2-ct-more">
          <LocaleLink className="v2-btn ol" href="/track">
            {t("support.trackOrder")}
          </LocaleLink>
          <LocaleLink className="v2-btn ol" href="/faq">
            {t("support.faq")}
          </LocaleLink>
        </div>
        {form ? <div className="v2-ct-form sapil-form">{form}</div> : null}
        {body ? <div className="v2-ct-body" dangerouslySetInnerHTML={{ __html: body }} /> : null}
      </div>
    </V2ShopFrame>
  );
}
