import { sanitizePageHtml, withoutRepeatedTitle } from "@/lib/html/sanitizePageHtml";
import type { Translator } from "@/lib/i18n/messages";
import type { SitePage } from "../api/sitePages.service";
import { D2Hero, D2SectionList } from "./D2Sections";
import type { D2Section } from "./sitePageSections";

/** A policy's type (Pages & policies) → its page key under Website → Page designs. */
export const POLICY_PAGE_KEYS = {
  EXCHANGE: "policy.exchange-return",
  REFUND: "policy.refund",
  SHIPPING: "policy.shipping",
  TERMS: "policy.terms",
  PRIVACY: "policy.privacy",
} as const;

export function policyPageKey(policyType: string | null | undefined) {
  return policyType && policyType in POLICY_PAGE_KEYS
    ? POLICY_PAGE_KEYS[policyType as keyof typeof POLICY_PAGE_KEYS]
    : null;
}

/** The policy text in Design 2's type: headings in copper capitals, text in the page's reading size. */
const policyBody = [
  "site-page-body",
  "[&_h2]:mt-10! [&_h2]:mb-3! [&_h2]:text-title-lg! [&_h2]:font-normal! [&_h2]:text-d2-espresso! first:[&_h2]:mt-0!",
  "[&_h3]:mt-7! [&_h3]:mb-2! [&_h3]:text-title-sm! [&_h3]:font-medium! [&_h3]:text-d2-espresso!",
  "[&_p]:text-body-lg! [&_p]:leading-7! [&_p]:text-d2-cocoa!",
  "[&_li]:text-body-lg! [&_li]:leading-7! [&_li]:text-d2-cocoa!",
  "[&_a]:text-d2-copper! [&_a]:underline! [&_a]:underline-offset-2!",
  "[&_table]:w-full [&_td]:border-d2-line [&_th]:border-d2-line",
].join(" ");

/**
 * A policy (exchange and return, refund, shipping, terms, privacy), Design 2: the photo banner,
 * the page's figures, then the market's whole policy text (Pages & policies — the text orders
 * record, never shortened) and its contact details, then the page's links and call to action.
 */
export function D2PolicyPage({
  t,
  sections,
  page,
  contactDetails,
  contactDetailsLabel,
}: {
  t: Translator;
  sections: D2Section[];
  page: SitePage;
  contactDetails?: SitePage | null;
  contactDetailsLabel: string;
}) {
  const hero = sections.find((section) => section.type === "PAGE_HERO");
  if (!hero || hero.type !== "PAGE_HERO") return null;
  // The figures or highlight cards right under the banner sit over its edge, as the design shows.
  const next = sections[sections.indexOf(hero) + 1];
  const lead = next && (next.type === "FACT_CARDS" || next.type === "INFO_CARDS") ? [next] : [];
  const rest = sections.filter((section) => section !== hero && !lead.some((item) => item === section));
  const body = withoutRepeatedTitle(sanitizePageHtml(page.bodyHtml, { demoteH1: true }), page.title);
  const contact = contactDetails ? sanitizePageHtml(contactDetails.bodyHtml, { demoteH1: true }) : "";

  return (
    <div className="bg-d2-ivory text-body-lg leading-6.75 text-d2-espresso">
      <D2Hero
        config={{ ...hero.config, title: hero.config.title || page.title }}
        breadcrumb={{ homeLabel: t("home"), label: page.title, ariaLabel: t("designPages.breadcrumb") }}
      />
      {lead.length ? (
        <section className="d2-gutter">
          <ul className="relative -mt-7 grid grid-cols-1 overflow-hidden d2-card md:-mt-14 md:auto-cols-fr md:grid-flow-col">
            {lead.flatMap((section) =>
              section.type === "FACT_CARDS"
                ? section.config.items.map((fact) => (
                    <li
                      key={fact.id}
                      className="flex flex-col gap-2 border-d2-line p-8 not-last:border-b md:not-last:border-e md:not-last:border-b-0"
                    >
                      <p className="text-d2-figure leading-12 font-light text-d2-copper">{fact.figure}</p>
                      <p className="text-body-lg leading-6.75 font-medium">{fact.label}</p>
                      {fact.text ? <p className="text-body leading-6 text-d2-cocoa">{fact.text}</p> : null}
                    </li>
                  ))
                : section.type === "INFO_CARDS"
                  ? section.config.items.map((card) => (
                      <li
                        key={card.id}
                        className="flex flex-col gap-2 border-d2-line p-8 not-last:border-b md:not-last:border-e md:not-last:border-b-0"
                      >
                        <h2 className="text-title-sm leading-6.5 font-medium">{card.title}</h2>
                        <p className="text-body-lg leading-6.75 text-d2-cocoa">{card.body}</p>
                      </li>
                    ))
                  : [],
            )}
          </ul>
        </section>
      ) : null}
      {body ? (
        <section className="d2-gutter pt-16 md:pt-20">
          <div className="d2-card px-6 py-8 md:px-12 md:py-12">
            <div className={policyBody} dangerouslySetInnerHTML={{ __html: body }} />
          </div>
        </section>
      ) : null}
      {contact ? (
        <section className="d2-gutter pt-8" aria-labelledby="d2-contact-details">
          <div className="d2-card px-6 py-8 md:px-12">
            <h2 id="d2-contact-details" className="d2-eyebrow text-d2-copper">
              {contactDetailsLabel}
            </h2>
            <div className={`${policyBody} mt-4`} dangerouslySetInnerHTML={{ __html: contact }} />
          </div>
        </section>
      ) : null}
      <div className="pt-8 md:pt-12">
        <D2SectionList sections={rest} t={t} whatsappUrl={null} />
      </div>
    </div>
  );
}
