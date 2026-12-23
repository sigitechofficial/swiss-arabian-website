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
    <div className="bg-d2-ivory text-body-lg leading-6.75 text-d2-espresso">
      <D2Hero
        config={hero.config}
        breadcrumb={{
          homeLabel: t("home"),
          label: hero.config.title || title,
          ariaLabel: t("designPages.breadcrumb"),
        }}
      />
      {figures && figures.type === "FACT_CARDS" ? (
        <section className="d2-gutter">
          <ul className="relative -mt-7 grid grid-cols-1 overflow-hidden d2-card md:-mt-14 md:auto-cols-fr md:grid-flow-col">
            {figures.config.items.map((fact) => (
              <li
                key={fact.id}
                className="flex flex-col gap-2 border-d2-line p-8 not-last:border-b md:not-last:border-e md:not-last:border-b-0"
              >
                <p className="text-d2-figure leading-12 font-light text-d2-copper">
                  {fact.figure}
                </p>
                <p className="text-body-lg leading-6.75 text-d2-cocoa">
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

      <div className="pt-4 md:pt-8">
        <D2SectionList sections={rest} t={t} whatsappUrl={null} />
      </div>
    </div>
  );
}
