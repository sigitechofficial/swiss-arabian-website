import { readingHeadingSize } from "@/styles/headingSize";
import type { ReactNode } from "react";
import { CmsCtaLink } from "@/features/cms/components/CmsCtaLink";
import type { Translator } from "@/lib/i18n/messages";
import { D2Hero, D2SectionList, d2Href } from "./D2Sections";
import type { D2Section } from "./sitePageSections";

type CtaConfig = Extract<D2Section, { type: "CTA_BAND" }>["config"];

/**
 * The card over the banner's edge (Design 2: Join our team, Become a sales partner, Product
 * catalogue): the call to action's heading and line on the start side, its buttons on the end side.
 * `primaryHref` replaces the first button's address when the page has its own (the catalogue file).
 */
export function D2LeadCard({ config, primaryHref }: { config: CtaConfig; primaryHref?: string | null }) {
  const href = primaryHref ?? d2Href(config.link);
  const secondHref = d2Href(config.secondaryLink);
  return (
    <section className="d2-gutter">
      <div className="relative -mt-7 flex flex-col gap-5 d2-card px-5 py-6 md:-mt-14 md:flex-row md:items-center md:justify-between md:gap-10 md:p-8">
        <div className="flex max-w-150 flex-col gap-1.5">
          {config.eyebrow ? <p className="d2-eyebrow text-d2-copper">{config.eyebrow}</p> : null}
          <h2 className={`${readingHeadingSize} font-normal`}>{config.heading}</h2>
          {config.body ? <p className="text-body-lg leading-6.75 text-d2-cocoa">{config.body}</p> : null}
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          {href ? (
            <CmsCtaLink href={href} className="d2-btn d2-btn-primary whitespace-nowrap">
              {config.ctaLabel}
            </CmsCtaLink>
          ) : null}
          {secondHref && config.secondaryCtaLabel ? (
            <CmsCtaLink href={secondHref} className="d2-btn d2-btn-outline">
              {config.secondaryCtaLabel}
            </CmsCtaLink>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/**
 * A Design 2 site page made only of its published sections (Website → Design 2 pages): the photo
 * banner, a call-to-action card over its edge when the next section is one (or `lead`, a part the
 * page draws itself, such as the courier lookup), then the rest in the order staff set.
 */
export function D2SitePage({
  t,
  sections,
  fallbackTitle,
  lead,
  leadReplacesCta = false,
  primaryHref,
  whatsappUrl = null,
}: {
  t: Translator;
  sections: D2Section[];
  /** The banner title when staff left it empty (the page's own title). */
  fallbackTitle?: string;
  lead?: ReactNode;
  /** `lead` does what the call-to-action card after the banner did (a form in place of its button). */
  leadReplacesCta?: boolean;
  primaryHref?: string | null;
  whatsappUrl?: string | null;
}) {
  const hero = sections.find((section) => section.type === "PAGE_HERO");
  if (!hero || hero.type !== "PAGE_HERO") return null;
  const next = sections[sections.indexOf(hero) + 1];
  const ctaLead = (!lead || leadReplacesCta) && next?.type === "CTA_BAND" ? next : null;
  const rest = sections.filter((section) => section !== hero && section !== ctaLead);
  const title = hero.config.title || fallbackTitle || "";
  return (
    <div className="medium-only bg-d2-ivory text-body-lg leading-6.75 text-d2-espresso">
      <D2Hero
        config={{ ...hero.config, title }}
        breadcrumb={{ homeLabel: t("home"), label: title, ariaLabel: t("designPages.breadcrumb") }}
        compact={leadReplacesCta}
      />
      {lead ?? (ctaLead && ctaLead.type === "CTA_BAND" ? <D2LeadCard config={ctaLead.config} primaryHref={primaryHref} /> : null)}
      <div className={leadReplacesCta ? "[&>section]:py-10 md:[&>section]:py-14" : "pt-4"}>
        <D2SectionList sections={rest} t={t} whatsappUrl={whatsappUrl} />
      </div>
    </div>
  );
}
