import type { D2Section } from "../sitePageSections";

/**
 * With a form of our own the page keeps to as few words as it can (owner, 2026-12-31): the facts, steps and
 * links staff published around it are not shown. Any other section stands under the form.
 */
const LEFT_OUT: ReadonlySet<D2Section["type"]> = new Set(["FACT_CARDS", "STEPS", "LINK_CARDS"]);

/** What a designed page still shows under its form: never the banner, nor the card whose button the form replaces. */
export function sectionsBesideForm(sections: readonly D2Section[]): D2Section[] {
  const hero = sections.find((section) => section.type === "PAGE_HERO");
  return sections.filter(
    (section, index) =>
      section !== hero && !LEFT_OUT.has(section.type) && !(section.type === "CTA_BAND" && sections[index - 1] === hero),
  );
}
