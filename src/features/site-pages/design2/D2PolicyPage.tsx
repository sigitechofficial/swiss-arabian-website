import { sanitizePageHtml, withoutRepeatedTitle } from "@/lib/html/sanitizePageHtml";
import type { Translator } from "@/lib/i18n/messages";
import type { SitePage } from "../api/sitePages.service";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import type { D2EstimatorMethod } from "./estimatorMethod";
import { policyBodyClass as policyBody, readableTitle, type D2Rule } from "./D2PolicySections";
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

/**
 * A policy (exchange and return, refund, shipping, terms, privacy), Design 2: the photo banner,
 * the page's parts in the order staff set, drawn from the market's own settings where they exist
 * (After-sales rules, delivery methods), the policy's own text (Pages & policies — the text orders
 * record, never shortened: where staff placed it, or behind "Read the full policy"), its contact
 * details, and the market's other policies.
 */
export function D2PolicyPage({
  t,
  sections,
  page,
  contactDetails,
  contactDetailsLabel,
  rules,
  delivery,
  otherPolicies,
  whatsappUrl,
  locale,
}: {
  t: Translator;
  sections: D2Section[];
  page: SitePage;
  contactDetails?: SitePage | null;
  contactDetailsLabel: string;
  rules: D2Rule[];
  delivery: { methods: D2EstimatorMethod[]; currencyCode: string | null } | null;
  otherPolicies: Array<{ path: string; title: string }>;
  /** The market's WhatsApp link (customer care settings), for the help topics' chat buttons. */
  whatsappUrl: string | null;
  locale: string;
}) {
  const hero = sections.find((section) => section.type === "PAGE_HERO");
  if (!hero || hero.type !== "PAGE_HERO") return null;
  const title = readableTitle(page.title, locale);
  // Figures or highlight cards right under the banner sit over its edge, as the design shows.
  const next = sections[sections.indexOf(hero) + 1];
  const lead = next && (next.type === "FACT_CARDS" || next.type === "INFO_CARDS") ? [next] : [];
  const placed = sections.some((section) => section.type === "POLICY_TEXT");
  const rest: D2Section[] = [
    ...sections.filter((section) => section !== hero && !lead.some((item) => item === section)),
    // Never left out: without a place set by staff, the whole text closes the page.
    ...(placed
      ? []
      : [{ id: "policy-text", type: "POLICY_TEXT", config: { layout: "panel", heading: null } } as D2Section]),
  ];
  // The policies row stands apart from the part before it: ivory after a linen band, linen otherwise.
  const last = rest[rest.length - 1];
  const afterLinen =
    last?.type === "LINK_CARDS" ||
    last?.type === "STEPS" ||
    (last?.type === "INFO_CARDS" && last.config.layout === "grid");
  const body = withoutRepeatedTitle(sanitizePageHtml(page.bodyHtml, { demoteH1: true }), page.title);
  const contact = contactDetails ? sanitizePageHtml(contactDetails.bodyHtml, { demoteH1: true }) : "";

  return (
    <div className="bg-d2-ivory text-body-lg leading-6.75 text-d2-espresso">
      <D2Hero
        config={{ ...hero.config, title: hero.config.title || title }}
        breadcrumb={{ homeLabel: t("home"), label: hero.config.title || title, ariaLabel: t("designPages.breadcrumb") }}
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
                      <p className="text-body-lg leading-6.75 text-d2-cocoa">{fact.label}</p>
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
      <D2SectionList
        sections={rest}
        t={t}
        whatsappUrl={whatsappUrl}
        rules={rules}
        delivery={delivery}
        policyHtml={body}
        locale={locale}
      />
      {contact ? (
        <section className="d2-gutter pb-8" aria-labelledby="d2-contact-details">
          <div className="d2-card px-6 py-8 md:px-12">
            <h2 id="d2-contact-details" className="d2-eyebrow text-d2-copper">
              {contactDetailsLabel}
            </h2>
            <div className={`${policyBody} mt-4`} dangerouslySetInnerHTML={{ __html: contact }} />
          </div>
        </section>
      ) : null}
      {otherPolicies.length ? (
        <nav
          aria-label={t("designPages.otherPolicies")}
          className={`d2-gutter py-10 ${afterLinen ? "border-t border-d2-line bg-d2-ivory" : "bg-d2-linen"}`}
        >
          <ul className="flex flex-wrap gap-x-8 gap-y-3">
            {otherPolicies.map((policy) => (
              <li key={policy.path}>
                <LocaleLink
                  href={policy.path}
                  className="text-body text-d2-copper underline underline-offset-3 hover:text-d2-espresso"
                >
                  {readableTitle(policy.title, locale)}
                </LocaleLink>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
