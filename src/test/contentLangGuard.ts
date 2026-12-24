/**
 * B18-1 guard: in a homepage the CMS serves in its fallback language, the editor's text carries the
 * content's language and the shop's own labels keep the page's. Shared by both brands' section tests.
 */
import type { CmsSection } from "@/features/cms/types/cmsHome.types";

/** Data that is the catalog's (resolved in the page's language), not text the CMS editor wrote. */
const CATALOG_KEYS = new Set(["product", "products", "collection", "summary"]);
/** CMS values only ever shown inside one of the shop's own sentences ("… with notes of vanilla"). */
const IN_SHOP_SENTENCES = new Set(["notes"]);
const NOT_TEXT = /^(id|type|url|href|slug|sku|source|layout|align|style|icon|seedKey|currencyCode|.*(Id|Ids|Url|Href|Color|Colour|Image|Media|Index|Count|Limit)|image|media|video|wallColor|tint|tileColor|link|secondaryLink|autoAdvance|limit|position)$/;

/** The text in these sections: what the CMS editor wrote, and what the catalog supplies. */
export function sectionTexts(sections: CmsSection[]): { cms: string[]; both: string[] } {
  const cms = new Set<string>();
  const catalog = new Set<string>();
  const walk = (value: unknown, key: string, inCatalog: boolean) => {
    if (NOT_TEXT.test(key) || IN_SHOP_SENTENCES.has(key)) return;
    const fromCatalog = inCatalog || CATALOG_KEYS.has(key);
    if (typeof value === "string") {
      if (/\p{L}/u.test(value) && value.trim().length > 1) (fromCatalog ? catalog : cms).add(value.trim());
    } else if (Array.isArray(value)) value.forEach((item) => walk(item, key, fromCatalog));
    else if (value && typeof value === "object") Object.entries(value).forEach(([k, v]) => walk(v, k, fromCatalog));
  };
  sections.forEach((section) => walk(section.data, "", false));
  // A string the catalog also supplies (a tile titled like its collection) cannot tell its holder apart.
  return { cms: [...cms].filter((text) => !catalog.has(text)), both: [...cms].filter((text) => catalog.has(text)) };
}

export const norm = (text: string | null | undefined) => (text ?? "").replace(/[\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim();

/** The deepest elements whose text contains `text`. */
export function holders(root: HTMLElement, text: string): HTMLElement[] {
  const all = [...root.querySelectorAll<HTMLElement>("*")].filter((el) => norm(el.textContent).includes(text));
  return all.filter((el) => ![...el.children].some((child) => norm(child.textContent).includes(text)));
}


/**
 * CMS strings shown alone but not under `lang`, and marked elements that are not CMS text.
 * `asShown`: how the brand writes a CMS string on the page, when not as typed.
 */
export function contentLangProblems(
  root: HTMLElement,
  sections: CmsSection[],
  lang: string,
  asShown: (text: string) => string = (text) => text,
) {
  const texts = sectionTexts(sections);
  const cms = texts.cms.map(asShown);
  const both = texts.both.map(asShown);
  const unmarked: string[] = [];
  for (const text of cms) {
    // Only elements showing that text alone: a CMS value inside one of the shop's own sentences
    // ("Room II · Sarab") belongs to the sentence, which is the page's language.
    for (const el of holders(root, text).filter((holder) => norm(holder.textContent) === text)) {
      if (el.closest("[lang]")?.getAttribute("lang") !== lang) unmarked.push(text);
    }
  }
  const strays = [...root.querySelectorAll<HTMLElement>(`[lang="${lang}"]`)]
    .map((el) => norm(el.textContent))
    .filter((text) => text && ![...cms, ...both].some((known) => known.includes(text) || text.includes(known)));
  return { unmarked: [...new Set(unmarked)], strays: [...new Set(strays)], checked: cms.length };
}
