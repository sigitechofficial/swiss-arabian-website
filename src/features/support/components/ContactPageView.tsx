import type { ReactNode } from "react";
import { Headset } from "lucide-react";
import { CheckoutStateShell } from "@/features/checkout/components/CheckoutStateShell";
import { sanitizePageHtml } from "@/lib/html/sanitizePageHtml";
import type { Translator } from "@/lib/i18n/messages";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import type { SupportContact } from "../api/supportContact.service";
import { SupportContactLinks } from "./SupportContactLinks";
import { contactSections } from "../utils/contactSections";
import { surfaceCard, surfaceCardPad } from "@/styles/shopChrome";
import {
  pageHeroBadge,
  pageHeroCardTitle,
  pageHeroHeader,
  pageHeroIntro,
  pageHeroTitle,
} from "@/styles/pageHeroChrome";

/**
 * The market's own contact text (Pages & policies) laid out as cards: a section of the text is a
 * card, and a section made of several blocks (head office, customer care…) is a row of cards whose
 * pictures are shown as icons, as the old store did. Plain text without sections stays plain.
 */
const contactBody = [
  "site-page-body",
  // Sections: one card each.
  // (! where .site-page-body, plain CSS outside the layers, would win.)
  "[&>div]:m-0! [&>div+div]:mt-5!",
  // (surfaceCard, written out: Tailwind only sees whole class names.)
  "[&>div:not(:has(>div))]:rounded-[8px] [&>div:not(:has(>div))]:bg-white [&>div:not(:has(>div))]:shadow-[0_8px_28px_rgba(0,0,0,0.04)]",
  "[&>div:not(:has(>div))]:p-4 max-[767px]:[&>div:not(:has(>div))]:p-2",
  // A section of blocks: a row of cards.
  "[&>div:has(>div)]:grid [&>div:has(>div)]:gap-5 sm:[&>div:has(>div)]:grid-cols-2",
  "[&>div>div]:rounded-[8px] [&>div>div]:bg-white [&>div>div]:shadow-[0_8px_28px_rgba(0,0,0,0.04)]",
  "[&>div>div]:p-4 max-[767px]:[&>div>div]:p-2 [&>div>div>*+*]:mt-1.5!",
  // Their pictures are icons.
  "[&>div>div_img]:size-12! [&>div>div_img]:rounded-none! [&>div>div_img]:object-contain",
  // The first heading in a card sits at its top.
  "[&_div>h2:first-child]:mt-0! [&_div>h3:first-child]:mt-0!",
].join(" ");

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
}: {
  t: Translator;
  contact: SupportContact | null;
  /** The market's contact page text, or nothing. */
  bodyHtml?: string | null;
  /** The form staff put on the contact page. */
  form?: ReactNode;
}) {
  const clean = sanitizePageHtml(bodyHtml, { demoteH1: true });
  // Text saved flat by the admin editor gets the same sections and blocks as wrapped text.
  const body = clean ? contactSections(clean) : clean;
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

        {form}

        {body ? <div className={contactBody} dangerouslySetInnerHTML={{ __html: body }} /> : null}
      </div>
    </CheckoutStateShell>
  );
}
