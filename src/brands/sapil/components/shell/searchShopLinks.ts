/**
 * The shop's own places (the market's quick links and its menu: collections, categories, pages) that
 * the search sheet offers: all of them while the field is empty, and those whose name matches what is
 * typed while searching. Pure: the data is the market's navigation from the admin, nothing hard-coded.
 */
import type { MenuItem, ShopByChip } from "./shellData";
import { allOptions } from "./shellData";

export type SearchShopLink = Pick<ShopByChip, "id" | "label" | "href"> & Partial<Pick<ShopByChip, "color" | "sale">>;

/** Lower case, without accents or Arabic vowel marks, so "Émotion" matches "emotion". */
export function foldSearchText(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase().trim();
}

/** Every place once (by address, first wins): the quick links first, then the menu's entries and options. */
export function searchShopLinks(quickLinks: readonly SearchShopLink[], menu: readonly MenuItem[]): SearchShopLink[] {
  const seen = new Set<string>();
  const out: SearchShopLink[] = [];
  const add = (link: SearchShopLink) => {
    const key = link.href.trim();
    if (!key || key === "/" || key.startsWith("#") || seen.has(key)) return;
    seen.add(key);
    out.push(link);
  };
  quickLinks.forEach(add);
  for (const item of menu) {
    if (item.href) add({ id: item.id, label: item.label, href: item.href });
    for (const option of allOptions(item)) add({ id: option.id, label: option.label, href: option.href });
  }
  return out;
}

/**
 * The places whose name holds every typed word, each at the start of one of its words ("oud" finds
 * "Oudelicious" and "Royal Oud", not "Cloud"); names starting with the query first.
 */
export function matchShopLinks(links: readonly SearchShopLink[], query: string, limit = 6): SearchShopLink[] {
  const words = foldSearchText(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const scored: Array<{ link: SearchShopLink; score: number; index: number }> = [];
  links.forEach((link, index) => {
    const name = foldSearchText(link.label);
    const nameWords = name.split(/[\s\-–—/&·,.]+/).filter(Boolean);
    if (!words.every((word) => nameWords.some((w) => w.startsWith(word)))) return;
    scored.push({ link, score: name.startsWith(words.join(" ")) ? 0 : 1, index });
  });
  return scored
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.link);
}
