import type { Translator } from "@/lib/i18n/messages";
import { D2Hero, D2SectionList } from "./D2Sections";
import type { D2Section } from "./sitePageSections";

/**
 * Our story, Design 2, as the design lays it out, all from the page's own sections (Website → Pages,
 * filled with the story's words and pictures): the photo banner,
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
  // The facts strip (1974 / UAE / East & West) only repeated the hero and the sections below it, so
  // the page leaves it out (owner, 2027-01-01); its admin content is kept.
  const rest = sections.filter(
    (section) => section !== hero && section.type !== "FACT_CARDS",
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

      <div className="pt-2 md:pt-4">
        <D2SectionList sections={rest} t={t} whatsappUrl={null} />
      </div>
    </div>
  );
}
