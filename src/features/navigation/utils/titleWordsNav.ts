import type { ChromeNavItem } from "@/features/home/constants/chromeNav";
import { titleWords } from "@/lib/i18n/wordCase";

/** The header menu with labels typed all in capitals ("BEST SELLERS") shown as "Best Sellers". */
export function titleWordsNav(items: readonly ChromeNavItem[]): ChromeNavItem[] {
  return items.map((item) =>
    item.type === "link"
      ? { ...item, label: titleWords(item.label) }
      : {
          ...item,
          label: titleWords(item.label),
          groups: item.groups.map((group) => ({
            ...group,
            heading: titleWords(group.heading),
            links: group.links.map((link) => ({ ...link, label: titleWords(link.label) })),
          })),
        },
  );
}
