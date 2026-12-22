import type { StoryContent } from "@/features/site-pages/utils/storySections";
import type { Translator } from "@/lib/i18n/messages";
import { D2Hero, D2SectionList } from "./D2Sections";
import type { D2Section } from "./sitePageSections";

/**
 * Our story, Design 2: the photo banner and the page's sections (figures, call to action …) around
 * the market's own story (Pages & policies) — its banner pictures and every chapter, pictures and
 * words as the market wrote them, as Design 1 shows them. Design 2 changes the layout only.
 */
export function D2StoryPage({
  t,
  sections,
  title,
  story,
}: {
  t: Translator;
  sections: D2Section[];
  title: string;
  story: StoryContent;
}) {
  const hero = sections.find((section) => section.type === "PAGE_HERO");
  if (!hero) return null;
  const figures = sections.find((section) => section.type === "FACT_CARDS");
  const rest = sections.filter((section) => section !== hero && section !== figures);
  const picture = "[&_img]:block [&_img]:h-auto [&_img]:w-full [&_img]:rounded-2xl";

  return (
    <div className="bg-d2-ivory text-body-lg leading-6.75 text-d2-espresso">
      <D2Hero
        config={hero.config}
        breadcrumb={{ homeLabel: t("home"), label: hero.config.title || title, ariaLabel: t("designPages.breadcrumb") }}
      />
      {figures && figures.type === "FACT_CARDS" ? (
        <section className="d2-gutter">
          <ul className="relative -mt-7 grid grid-cols-1 overflow-hidden d2-card md:-mt-14 md:auto-cols-fr md:grid-flow-col">
            {figures.config.items.map((fact) => (
              <li
                key={fact.id}
                className="flex flex-col gap-2 border-d2-line p-8 not-last:border-b md:not-last:border-e md:not-last:border-b-0"
              >
                <p className="text-d2-figure leading-12 font-light text-d2-copper">{fact.figure}</p>
                <p className="text-body-lg leading-6.75 text-d2-cocoa">{fact.label}</p>
                {fact.text ? <p className="text-body leading-6 text-d2-cocoa">{fact.text}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {story.hero ? (
        <section className="d2-gutter pt-16 md:pt-24">
          <div className={`${picture} ${story.hero.phone ? "max-sm:hidden" : ""}`} dangerouslySetInnerHTML={{ __html: story.hero.wide }} />
          {story.hero.phone ? (
            <div className={`${picture} sm:hidden`} dangerouslySetInnerHTML={{ __html: story.hero.phone }} />
          ) : null}
          {story.extraHero.map((html, index) => (
            <div key={index} className={`${picture} mt-5`} dangerouslySetInnerHTML={{ __html: html }} />
          ))}
        </section>
      ) : null}

      {story.chapters.map((chapter, index) =>
        chapter.imagesHtml ? (
          <section key={index} className="d2-gutter pt-16 md:pt-24">
            <div className="flex flex-wrap items-center gap-x-18 gap-y-10">
              <div
                className={`min-w-0 flex-[1_1_420px] ${picture} [&_img]:aspect-4/3 [&_img]:object-cover ${index % 2 ? "md:order-2" : ""}`}
                dangerouslySetInnerHTML={{ __html: chapter.imagesHtml }}
              />
              <div className="flex min-w-0 flex-[1.1_1_460px] flex-col gap-3.5">
                {chapter.titleHtml ? (
                  <h2
                    className="text-display-sm leading-8 font-normal text-balance md:text-display md:leading-10.5"
                    dangerouslySetInnerHTML={{ __html: chapter.titleHtml }}
                  />
                ) : null}
                {chapter.bodyHtml ? (
                  <div
                    className="site-page-body text-body-lg! leading-6.75! text-d2-cocoa!"
                    dangerouslySetInnerHTML={{ __html: chapter.bodyHtml }}
                  />
                ) : null}
              </div>
            </div>
          </section>
        ) : (
          <section key={index} className="mt-16 bg-d2-linen d2-gutter py-16 md:mt-24 md:py-24">
            <div className="flex flex-wrap gap-x-18 gap-y-5">
              {chapter.titleHtml ? (
                <h2
                  className="flex-[1_1_380px] text-display-sm leading-8 font-normal text-balance md:text-display md:leading-10.5"
                  dangerouslySetInnerHTML={{ __html: chapter.titleHtml }}
                />
              ) : null}
              {chapter.bodyHtml ? (
                <div
                  className="site-page-body flex-[1.3_1_460px] text-body-lg! leading-6.75! text-d2-cocoa!"
                  dangerouslySetInnerHTML={{ __html: chapter.bodyHtml }}
                />
              ) : null}
            </div>
          </section>
        ),
      )}

      <div className="pt-16 md:pt-24">
        <D2SectionList sections={rest} t={t} whatsappUrl={null} />
      </div>
    </div>
  );
}
