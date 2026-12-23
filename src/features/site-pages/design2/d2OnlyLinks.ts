import type { CmsLink } from "@/features/cms/types/cmsHome.types";
import { resolveCmsLink } from "@/features/cms/utils/resolveCmsLink";
import type { PageKey } from "@/lib/site/pageDesigns.core";
import type { D2Section } from "./sitePageSections";

/**
 * Pages that exist only in Design 2 (d2OnlyPage): without Design 2 chosen and published their
 * address is a 404, so a link to one is shown only while the page is live.
 */
export const D2_ONLY_PAGES: Readonly<Record<string, PageKey>> = {
  "/track-with-courier": "track-courier",
  "/join-our-team": "join-our-team",
  "/become-a-sales-partner": "sales-partner",
};

function target(link: unknown): PageKey | null {
  const href = resolveCmsLink(link as CmsLink | null | undefined);
  return href ? (D2_ONLY_PAGES[href] ?? null) : null;
}

/** The Design 2 only pages the sections link to (link lists, help topics, info card links, call-to-action bands). */
export function linkedD2OnlyPages(sections: readonly D2Section[]): PageKey[] {
  const keys = new Set<PageKey>();
  for (const section of sections) {
    const links =
      section.type === "LINK_CARDS" || section.type === "HELP_TOPICS" || section.type === "INFO_CARDS"
        ? section.config.items.map((item) => item.link)
        : section.type === "CTA_BAND"
          ? [section.config.link]
          : [];
    for (const link of links) {
      const key = target(link);
      if (key) keys.add(key);
    }
  }
  return [...keys];
}

/**
 * Leaves out what leads to a page that is not live here: a link in a list, a help topic (its button
 * is the link), an info card's link (the card stays), or a call-to-action band. A list or topic set left empty goes too.
 */
export function withoutLinksTo(sections: readonly D2Section[], gone: ReadonlySet<PageKey>): D2Section[] {
  const live = (link: unknown) => {
    const key = target(link);
    return !key || !gone.has(key);
  };
  return sections.flatMap((section): D2Section[] => {
    if (section.type === "LINK_CARDS") {
      const items = section.config.items.filter((item) => live(item.link));
      if (items.length === section.config.items.length) return [section];
      return items.length ? [{ ...section, config: { ...section.config, items } }] : [];
    }
    if (section.type === "HELP_TOPICS") {
      const items = section.config.items.filter((item) => live(item.link));
      if (items.length === section.config.items.length) return [section];
      return items.length ? [{ ...section, config: { ...section.config, items } }] : [];
    }
    if (section.type === "INFO_CARDS") {
      // The card stays; only its link goes.
      if (section.config.items.every((item) => live(item.link))) return [section];
      const items = section.config.items.map((item) => (live(item.link) ? item : { ...item, link: null, linkLabel: null }));
      return [{ ...section, config: { ...section.config, items } }];
    }
    if (section.type === "CTA_BAND") return live(section.config.link) ? [section] : [];
    return [section];
  });
}
