import type { ChromeLink, ChromeNavItem } from "@/features/home/constants/chromeNav";
import type { NavItem, NavMenuPicture } from "../types/navigation";

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * "PERFUME OILS" → "perfume-oils" — the mega panel's DOM id and React key.
 * Letters of any script are kept ("عطور" → "عطور"): an ASCII-only slug made
 * every Arabic menu "", so their keys clashed and one hover opened them all.
 */
function slugId(value: string): string {
  return normalize(value)
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

function picture(item: NavItem): { picture?: NavMenuPicture } {
  return item.menuPicture ? { picture: item.menuPicture } : {};
}

function toLinks(items: readonly NavItem[]): ChromeLink[] {
  return items.flatMap((item) =>
    item.href ? [{ label: item.label, href: item.href, ...picture(item) }] : [],
  );
}

/**
 * Adapt the navigation API tree to the chrome navbar's shape.
 *
 * The API nests three levels, and a top-level menu mixes two child styles:
 *   item → GROUP_HEADER → links   (a titled column, e.g. PERFUMES → TYPE)
 *   item → links                  (loose links, e.g. INCENSE → DUKHOON…)
 *   item → link → links           (a linked column, e.g. PERFUMES → HAIR MIST → products)
 * Loose links have no heading of their own, so they're gathered into a single
 * column titled after their parent. A menu with no usable children degrades to
 * a plain link rather than an empty mega panel.
 */
export function chromeNavLinks(items: readonly ChromeNavItem[]) {
  return items.flatMap((item) =>
    item.href
      ? [{ label: item.label, href: item.href, ...(item.image ? { image: item.image } : {}) }]
      : [],
  );
}

export function apiNavToChromeNav(items: readonly NavItem[]): ChromeNavItem[] {
  const result: ChromeNavItem[] = [];

  for (const item of items) {
    // A GROUP_HEADER is a non-clickable label; it has no meaning at top level.
    if (item.type === "GROUP_HEADER") continue;

    const children = item.children ?? [];
    const groups: Array<{ heading: string; href?: string; links: ChromeLink[] }> = [];
    const loose: NavItem[] = [];

    for (const child of children) {
      const childLinks = toLinks(child.children ?? []);
      if (child.type === "GROUP_HEADER") {
        if (childLinks.length) groups.push({ heading: child.label, links: childLinks });
      } else if (childLinks.length) {
        // A link with its own links is a column whose heading is that link.
        groups.push({
          heading: child.label,
          ...(child.href ? { href: child.href } : {}),
          links: childLinks,
        });
      } else {
        loose.push(child);
      }
    }

    const looseLinks = toLinks(loose);
    if (looseLinks.length) {
      groups.unshift({ heading: item.label, links: looseLinks });
    }

    // `href` is required on a mega panel — fall back to the first child link
    // so the panel title is never a dead target.
    const href = item.href ?? groups[0]?.links[0]?.href ?? null;

    if (!groups.length || !href) {
      if (item.href) {
        result.push({
          type: "link",
          label: item.label,
          href: item.href,
          ...(item.image ? { image: item.image } : {}),
          ...picture(item),
        });
      }
      continue;
    }

    result.push({
      type: "mega",
      id: slugId(item.label) || `menu-${slugId(item.id) || result.length}`,
      label: item.label,
      href,
      groups,
      ...(item.image ? { image: item.image } : {}),
      ...picture(item),
    });
  }

  return result;
}
