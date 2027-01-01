import { Headset } from "lucide-react";
import { ContactTextCards } from "@/features/site-pages/contactText/ContactTextCards";
import { FormCard } from "@/features/website-forms/components/FormCard";
import type { WebsiteForm } from "@/features/website-forms/types";
import { CheckoutStateShell } from "@/features/checkout/components/CheckoutStateShell";
import { sanitizePageHtml } from "@/lib/html/sanitizePageHtml";
import type { Translator } from "@/lib/i18n/messages";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import type { SupportContact } from "../api/supportContact.service";
import { SupportContactLinks } from "./SupportContactLinks";
import { surfaceCard, surfaceCardPad } from "@/styles/shopChrome";
import {
  pageHeroBadge,
  pageHeroCardTitle,
  pageHeroHeader,
  pageHeroIntro,
  pageHeroTitle,
} from "@/styles/pageHeroChrome";


/**
 * `/contact` (UAE-G832): the shop's own heading in the shopper's language ("contact", the menu's
 * translated link text), the market's customer
 * care channels from its settings, then the market's contact text when it publishes one. The
 * page's imported title is not the heading (an old store's page was titled "contact us page
 * update"); it still names the page in search results.
 */
export function ContactPageView({
  t,
  contact,
  bodyHtml,
  form,
  zoneCode,
}: {
  t: Translator;
  contact: SupportContact | null;
  /** The market's contact page text, or nothing. */
  bodyHtml?: string | null;
  /** The "Contact us" form while staff have it on (Website → Forms). */
  form?: WebsiteForm | null;
  zoneCode?: string | null;
}) {
  const clean = sanitizePageHtml(bodyHtml, { demoteH1: true });
  // Text saved flat by the admin editor gets the same sections and blocks as wrapped text.
  return (
    <CheckoutStateShell current={t("contact")}>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 pt-2 pb-16 sm:pt-4">
        <header className={pageHeroHeader}>
          <span className={pageHeroBadge} aria-hidden="true">
            <Headset strokeWidth={1.5} />
          </span>
          <h1 className={pageHeroTitle}>{t("contact")}</h1>
          <p className={pageHeroIntro}>{t("support.intro")}</p>
        </header>

        <section className={`${surfaceCard} ${surfaceCardPad}`} aria-labelledby="support-channels">
          <h2 id="support-channels" className={`${pageHeroCardTitle} mb-4`}>
            {t("support.channels")}
          </h2>
          {contact ? (
            <SupportContactLinks contact={contact} t={t} />
          ) : (
            <p className="m-0 text-body-sm leading-[1.6] text-[var(--ink-2)] [&_a]:font-medium [&_a]:text-copper [&_a]:underline [&_a]:underline-offset-[3px]">
              {t("support.none")} <LocaleLink href="/track">{t("support.trackOrder")}</LocaleLink> ·{" "}
              <LocaleLink href="/faq">{t("support.faq")}</LocaleLink>
            </p>
          )}
        </section>

        {form && zoneCode ? <FormCard form={form} zoneCode={zoneCode} title={t("forms.railTitle.contact")} wideTexts /> : null}
        {clean ? <ContactTextCards html={clean} /> : null}
      </div>
    </CheckoutStateShell>
  );
}
