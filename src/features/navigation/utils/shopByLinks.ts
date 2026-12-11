import type { NavItem } from "../types/navigation";

/** One link of a market's "Shop by" row (chips under the header). */
export type ShopByLink = { id: string; label: string; href: string };

/** The market's own "Shop by" menu (admin: Website → Navigation, slot Shop by), in its order. */
export function shopByLinksFromMenu(items: readonly NavItem[], max: number): ShopByLink[] {
  const links: ShopByLink[] = [];
  for (const item of items) {
    if (links.length >= max) break;
    const href = item.href?.trim();
    if (href) links.push({ id: item.id, label: item.label, href });
  }
  return links;
}

/**
 * For a market without a "Shop by" menu: the collection links of its header menu (its dropdowns'
 * collections), first seen first.
 */
export function shopByLinksFromNav(items: readonly NavItem[], max: number): ShopByLink[] {
  const seen = new Set<string>();
  const links: ShopByLink[] = [];
  const visit = (nodes: readonly NavItem[], depth: number) => {
    for (const node of nodes) {
      if (links.length >= max) return;
      if (depth > 0 && node.type === "COLLECTION" && node.href && !seen.has(node.href)) {
        seen.add(node.href);
        links.push({ id: node.id, label: node.label, href: node.href });
      }
      if (node.children?.length) visit(node.children, depth + 1);
    }
  };
  visit(items, 0);
  return links;
}

/**
 * The "Shop by" row's links, both brands: the market's Shop-by menu when it has one, otherwise
 * the header menu's collections.
 */
export function shopByLinks(
  shopByNav: readonly NavItem[] | null | undefined,
  headerNav: readonly NavItem[],
  limits: { menu: number; fallback: number },
): ShopByLink[] {
  const fromMenu = shopByNav?.length ? shopByLinksFromMenu(shopByNav, limits.menu) : [];
  return fromMenu.length ? fromMenu : shopByLinksFromNav(headerNav, limits.fallback);
}
