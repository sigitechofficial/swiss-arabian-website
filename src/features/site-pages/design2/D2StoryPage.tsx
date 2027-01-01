import type { Translator } from "@/lib/i18n/messages";
import { D2Hero, D2SectionList } from "./D2Sections";
import type { D2Section } from "./sitePageSections";

/**
 * Our story, Design 2, as the design lays it out, all from the page's own sections (Website → Pages,
 * filled with the story's words and pictures): the photo banner, the figures card over its edge,
 * then the beginning, two worlds, the promise and the closing card. The market's Pages & policies
 * story feeds Design 1.
 */
export function D2StoryPage({
  t,
  sections,
  title,
}: {
  t: Translator;
  sections: D2Section[];
  title: string;
}) {
  const hero = sections.find((section) => section.type === "PAGE_HERO");
  if (!hero) return null;
  const figures = sections.find((section) => section.type === "FACT_CARDS");
  const rest = sections.filter(
    (section) => section !== hero && section !== figures,
  );

  return (
    <div className="medium-only bg-d2-ivory text-body-lg leading-6.75 text-d2-espresso">
      {/* The short banner the policy pages use (owner, 2027-01-01: shorter hero, smaller type). */}
      <D2Hero
        compact
        smallTitle
        config={hero.config}
        breadcrumb={{
          homeLabel: t("home"),
          label: hero.config.title || title,
          ariaLabel: t("designPages.breadcrumb"),
        }}
      />
      {figures && figures.type === "FACT_CARDS" ? (
        <section className="d2-gutter">
          <ul className="relative -mt-6 grid grid-cols-1 overflow-hidden d2-card md:-mt-10 md:auto-cols-fr md:grid-flow-col">
            {figures.config.items.map((fact) => (
              <li
                key={fact.id}
                className="flex flex-col gap-1 px-6 py-4 md:py-5"
              >
                <p className="text-display-sm leading-tight font-light text-d2-copper">
                  {fact.figure}
                </p>
                <p className="text-body leading-6 text-d2-cocoa">
                  {fact.label}
                </p>
                {fact.text ? (
                  <p className="text-body leading-6 text-d2-cocoa">
                    {fact.text}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="pt-2 md:pt-4">
        <D2SectionList sections={rest} t={t} whatsappUrl={null} />
      </div>
    </div>
  );
}
