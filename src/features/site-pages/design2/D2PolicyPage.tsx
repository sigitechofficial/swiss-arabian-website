import type { CSSProperties } from "react";
import {
  sanitizePageHtml,
  withoutRepeatedTitle,
} from "@/lib/html/sanitizePageHtml";
import type { Translator } from "@/lib/i18n/messages";
import type { SitePage } from "../api/sitePages.service";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import type { D2EstimatorMethod } from "./estimatorMethod";
import { readableTitle, type D2Rule } from "./D2PolicySections";
import { readingFontStack } from "@/fonts/readingFont";
import {
  D2FoldCard,
  foldBodyClass,
  policyFolds,
  type D2Fold,
} from "./D2PolicyFolds";
import { CmsCtaLink } from "@/features/cms/components/CmsCtaLink";
import { d2Href, D2Hero, D2SectionList } from "./D2Sections";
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
 * A policy (exchange and return, refund, shipping, terms, privacy), Design 2, compact (owner
 * 2026-12-29: minimalist, all of the content, less scrolling): a lower photo banner with the key
 * figures under it, then one reading column of cards — the page's parts in the order staff set,
 * drawn from the market's own settings where they exist (After-sales rules, delivery methods), the
 * policy's own text (Pages & policies, never shortened, each topic folding on its own), its contact
 * details — with the market's other policies beside it on laptops. The first card stands open (the
 * policy stated on arrival), the rest fold; help topics leave only their next-step buttons. Body text is in the
 * reading font (src/fonts/readingFont.ts), headings in the house font; no eyebrows.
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
  delivery: {
    methods: D2EstimatorMethod[];
    currencyCode: string | null;
  } | null;
  otherPolicies: Array<{ path: string; title: string }>;
  /** The market's WhatsApp link (customer care settings), for the help topics' chat buttons. */
  whatsappUrl: string | null;
  locale: string;
}) {
  const hero = sections.find((section) => section.type === "PAGE_HERO");
  if (!hero || hero.type !== "PAGE_HERO") return null;
  const title = readableTitle(page.title, locale);
  // A policy states its rules; it does not quiz the shopper (owner 2026-12-29). Help topics
  // ("What happened?") repeat rules the cards already state, so only their next steps stay: one
  // button per place they lead (staff's own button words and links), in the banner.
  const helpTopics = sections.filter(
    (section) => section.type === "HELP_TOPICS",
  );
  const actions = helpTopics
    .flatMap((section) =>
      section.type === "HELP_TOPICS" ? section.config.items : [],
    )
    .flatMap((item) => {
      const href = d2Href(item.link);
      return href ? [{ id: item.id, label: item.ctaLabel, href }] : [];
    })
    .filter(
      (action, index, all) =>
        all.findIndex((other) => other.href === action.href) === index,
    );
  const shown = sections.filter((section) => section.type !== "HELP_TOPICS");
  // Right under the banner, over its edge: the key figures, or the delivery estimator.
  const next = shown[shown.indexOf(hero) + 1];
  const figures =
    next && (next.type === "FACT_CARDS" || next.type === "INFO_CARDS")
      ? next
      : null;
  const tool = next && next.type === "DELIVERY_ESTIMATOR" ? next : null;
  const placed = sections.some((section) => section.type === "POLICY_TEXT");
  const rest: D2Section[] = [
    ...shown.filter(
      (section) => section !== hero && section !== figures && section !== tool,
    ),
    // Never left out: without a place set by staff, the whole text closes the page.
    ...(placed
      ? []
      : [
          {
            id: "policy-text",
            type: "POLICY_TEXT",
            config: { layout: "panel", heading: null },
          } as D2Section,
        ]),
  ];
  const body = withoutRepeatedTitle(
    sanitizePageHtml(page.bodyHtml, { demoteH1: true }),
    page.title,
  );
  const contact = contactDetails
    ? sanitizePageHtml(contactDetails.bodyHtml, { demoteH1: true })
    : "";
  const shared = { t, locale, rules, policyHtml: body, whatsappUrl, delivery };
  const folds: D2Fold[] = [
    ...rest.flatMap((section) => policyFolds(section, shared)),
    ...(contact
      ? [
          {
            id: "contact-details",
            title: contactDetailsLabel,
            body: (
              <div
                className={foldBodyClass}
                dangerouslySetInnerHTML={{ __html: contact }}
              />
            ),
          },
        ]
      : []),
  ];
  // The first card stands open, so the page states its policy on arrival; the rest fold.
  const openId = folds[0]?.id;
  const policies = otherPolicies.length ? (
    <nav
      aria-label={t("designPages.otherPolicies")}
      className="flex flex-col gap-3"
    >
      <p className="text-body-sm leading-5 font-normal text-d2-espresso">
        {t("designPages.otherPolicies")}
      </p>
      <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-2 p-0 lg:flex-col">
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
  ) : null;

  return (
    <div
      // Body text in the reading font, headings in the house font (design2.css, d2-reading).
      style={{ "--font-reading": readingFontStack } as CSSProperties}
      className="d2-reading bg-d2-ivory text-body-lg leading-6.75 text-d2-espresso [--d2-anchor-top:calc(var(--site-header-h,9.25rem)+1rem)]"
    >
      <D2Hero
        compact
        smallTitle
        imageBeside
        // No eyebrow over the title (owner 2026-12-29).
        config={{
          ...hero.config,
          eyebrow: null,
          title: hero.config.title || title,
        }}
        breadcrumb={{
          homeLabel: t("home"),
          label: hero.config.title || title,
          ariaLabel: t("designPages.breadcrumb"),
        }}
      >
        {actions.length ? (
          <div className="mt-2 flex flex-wrap gap-2.5">
            {actions.map((action, index) => (
              <CmsCtaLink
                key={action.id}
                href={action.href}
                className={`inline-flex min-h-10 items-center rounded-[2px] px-4 text-body-sm leading-5 no-underline ${
                  index
                    ? "border border-white/40 text-white hover:bg-white/10"
                    : "bg-d2-copper text-white hover:bg-d2-copper-dark"
                }`}
              >
                {action.label}
              </CmsCtaLink>
            ))}
          </div>
        ) : null}
      </D2Hero>
      {figures ? (
        <section className="d2-gutter">
          {/* Side by side from tablets; on phones one under the other, each figure beside its words. */}
          <ul className="relative -mt-8 grid grid-cols-1 overflow-hidden d2-card sm:auto-cols-fr sm:grid-flow-col md:-mt-12">
            {figures.type === "FACT_CARDS"
              ? figures.config.items.map((fact) => (
                  <li
                    key={fact.id}
                    className="grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-baseline gap-x-4 gap-y-0.5 border-d2-line px-5 py-3 not-last:border-b sm:flex sm:flex-col sm:gap-0.5 sm:not-last:border-e sm:not-last:border-b-0 sm:py-3.5 md:px-7 md:py-4"
                  >
                    <p
                      data-house-type
                      className="text-title-sm leading-6.5 font-light text-d2-copper sm:text-title-lg sm:leading-8"
                    >
                      {fact.figure}
                    </p>
                    <p className="text-body-sm leading-5 text-d2-cocoa">
                      {fact.label}
                    </p>
                    {fact.text ? (
                      <p className="col-start-2 text-body-sm leading-5 text-d2-cocoa">
                        {fact.text}
                      </p>
                    ) : null}
                  </li>
                ))
              : figures.type === "INFO_CARDS"
                ? figures.config.items.map((card) => (
                    <li
                      key={card.id}
                      className="flex flex-col gap-1 border-d2-line px-5 py-3.5 not-last:border-b sm:not-last:border-e sm:not-last:border-b-0 md:px-7 md:py-4"
                    >
                      <h2 className="text-body leading-5.5 font-normal">
                        {card.title}
                      </h2>
                      <p className="text-body-sm leading-5 text-d2-cocoa">
                        {card.body}
                      </p>
                    </li>
                  ))
                : null}
          </ul>
        </section>
      ) : null}
      {tool ? (
        <D2SectionList
          sections={[tool]}
          t={t}
          whatsappUrl={whatsappUrl}
          rules={rules}
          delivery={delivery}
          policyHtml={body}
          locale={locale}
          dense
        />
      ) : null}
      <div className="grid grid-cols-1 gap-x-14 gap-y-6 d2-gutter pt-8 pb-12 md:pt-10 md:pb-16 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="d2-sticky-side">{policies}</div>
        </aside>
        <div className="flex min-w-0 flex-col gap-2">
          {folds.map((fold) => (
            <D2FoldCard key={fold.id} fold={fold} open={fold.id === openId} />
          ))}
          {policies ? <div className="mt-5 lg:hidden">{policies}</div> : null}
        </div>
      </div>
    </div>
  );
}
