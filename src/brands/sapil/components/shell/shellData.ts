/**
 * Pure mapping from the shared navigation / CMS data to what the Sapil chrome draws.
 * No fetching here: the containers read the shared hooks and pass their data in.
 */
import type { NavItem } from "@/features/navigation/types/navigation";
import {
  shopByLinks,
  shopByLinksFromMenu,
  shopByLinksFromNav,
  type ShopByLink,
} from "@/features/navigation/utils/shopByLinks";
import { SAPIL_PASTELS, type SapilPastel } from "../../ui/shared";

export type MenuLink = { id: string; label: string; href: string; image?: string | null };

/** One main-menu entry: a plain link, or a dropdown with options (optionally in headed columns). */
export type MenuItem = {
  id: string;
  label: string;
  href: string | null;
  options: MenuLink[];
  columns: Array<{ id: string; heading: string; links: MenuLink[] }>;
};

function link(item: NavItem): MenuLink | null {
  return item.href ? { id: item.id, label: item.label, href: item.href, image: item.image ?? null } : null;
}

/** The market's header menu as v9 menu items (dropdowns from children; group headers become columns). */
export function menuItemsFromNav(items: readonly NavItem[]): MenuItem[] {
  const out: MenuItem[] = [];
  for (const item of items) {
    if (item.type === "GROUP_HEADER" && !item.children?.length) continue;
    const children = item.children ?? [];
    const columns = children
      .filter((c) => c.type === "GROUP_HEADER")
      .map((c) => ({
        id: c.id,
        heading: c.label,
        links: (c.children ?? []).map(link).filter((l): l is MenuLink => l !== null),
      }))
      .filter((c) => c.links.length > 0);
    const options = children
      .filter((c) => c.type !== "GROUP_HEADER")
      .map(link)
      .filter((l): l is MenuLink => l !== null);
    if (!item.href && !options.length && !columns.length) continue;
    out.push({ id: item.id, label: item.label, href: item.href, options, columns });
  }
  return out;
}

/** Every option of a dropdown (columns flattened), for the phone menu. */
export function allOptions(item: MenuItem): MenuLink[] {
  return [...item.options, ...item.columns.flatMap((c) => c.links)];
}

export type ShopByChip = { id: string; label: string; href: string; color: SapilPastel; sale?: boolean };

/** v9 chip colours, in its order (For Her peach, For Him sky, …). */
const CHIP_COLOURS: SapilPastel[] = ["peach", "sky", "lilac", "butter", "mint", "sage", "sand", "lime"];

export function pastelAt(index: number, palette: readonly SapilPastel[] = SAPIL_PASTELS): SapilPastel {
  return palette[((index % palette.length) + palette.length) % palette.length];
}

/** At most this many menu chips in the "Shop by" row (the price-edit chip comes on top). */
export const MAX_SHOP_BY_CHIPS = 8;

/**
 * "Shop by" chips from the market's dedicated Shop-by menu: its top-level items
 * in menu order. Every item with a link becomes a chip, whatever it opens (a
 * collection, a category, a product, a URL such as "/#mood"); colours follow the
 * v9 chip order. At most `max`.
 */
export function shopByChipsFromMenu(items: readonly NavItem[], max = MAX_SHOP_BY_CHIPS): ShopByChip[] {
  return withColours(shopByLinksFromMenu(items, max));
}

/**
 * The row's chips: the Shop-by menu when the market has one, otherwise the
 * collection links of the header menu (`shopByChipsFromNav`). The rule is shared with
 * Swiss Arabian (features/navigation/utils/shopByLinks).
 */
export function shopByChips(shopByNav: readonly NavItem[] | null | undefined, headerNav: readonly NavItem[]): ShopByChip[] {
  return withColours(shopByLinks(shopByNav, headerNav, { menu: MAX_SHOP_BY_CHIPS, fallback: 7 }));
}

/**
 * Fallback "Shop by" chips for a market without a Shop-by menu: the collection
 * links of the header menu (its dropdown options that open a collection), first
 * seen first, at most `max`.
 */
export function shopByChipsFromNav(items: readonly NavItem[], max = 7): ShopByChip[] {
  return withColours(shopByLinksFromNav(items, max));
}

/** Sapil's pastel for each chip, in order. */
function withColours(links: readonly ShopByLink[]): ShopByChip[] {
  return links.map((link, index) => ({ ...link, color: pastelAt(index, CHIP_COLOURS) }));
}

/** The middle price edit (v9: "Under AED 99" of 50 / 99 / 199). */
export function featuredPriceTier(tiers: readonly number[]): number | null {
  if (!tiers.length) return null;
  return tiers[Math.floor((tiers.length - 1) / 2)] ?? null;
}

export type FooterLink = { label: string; href: string };
export type FooterColumn = { id: string; heading: string; links: FooterLink[] };

/** The market's footer menu: each heading with links becomes a column; loose links share one. */
export function footerColumnsFromNav(items: readonly NavItem[]): FooterColumn[] {
  const columns: FooterColumn[] = [];
  const loose: FooterLink[] = [];
  for (const item of items) {
    const links = (item.children ?? []).flatMap((child) => (child.href ? [{ label: child.label, href: child.href }] : []));
    if (links.length) columns.push({ id: item.id, heading: item.label, links });
    else if (item.href) loose.push({ label: item.label, href: item.href });
  }
  if (loose.length) columns.push({ id: "links", heading: "", links: loose });
  return columns;
}

/**
 * Is `href` the page at `pathname` (locale prefix already stripped)? Query strings are ignored. A link
 * to a section ("/#collections", "#her") is never "this page": the admin's "Collections" → "/#collections"
 * and "Shop by Mood" → "/#mood" both lit up beige on the home page (owner 2026-12-15).
 */
export function isCurrentHref(href: string, pathname: string): boolean {
  if (/^https?:/i.test(href) || href.includes("#")) return false;
  const path = href.split(/[?#]/)[0] || "/";
  return path === pathname;
}
