"use client";

import { useMemo } from "react";
import { useNavigation } from "@/features/navigation";
import { useMarket } from "@/providers/MarketProvider";
import { allOptions, menuItemsFromNav, type MenuLink } from "../../components/shell/shellData";

/** The collection a link opens ("/collections/the-scent-society?x" → "the-scent-society"); null for other links. */
export function collectionSlugOf(href: string | null | undefined): string | null {
  const m = /^(?:https?:\/\/[^/]+)?(?:\/[a-z]{2}(?:-[a-z]{2})?)?\/collections\/([^/?#]+)/i.exec(href ?? "");
  return m ? decodeURIComponent(m[1]) : null;
}

/**
 * The v2 header's Collections menu: the market's own header menu (Website → Navigation, never a list written
 * here). The menu entry whose links open collections gives the list, in the admin's order; without such an
 * entry, every collection link of the header menu. Each collection once.
 */
export function collectionLinksFromMenu(items: ReturnType<typeof menuItemsFromNav>): MenuLink[] {
  const toCollections = (links: MenuLink[]) => links.filter((l) => collectionSlugOf(l.href));
  const entry = items
    .map((item) => ({ item, links: toCollections(allOptions(item)) }))
    .filter((e) => e.links.length > 0)
    .sort((a, b) => b.links.length - a.links.length)[0];
  const links = entry
    ? entry.links
    : items.flatMap((item) => [...(item.href ? [{ id: item.id, label: item.label, href: item.href }] : []), ...allOptions(item)]).filter((l) => collectionSlugOf(l.href));
  const seen = new Set<string>();
  return links.filter((l) => {
    const slug = collectionSlugOf(l.href)!;
    if (seen.has(slug)) return false;
    seen.add(slug);
    return true;
  });
}

/** The market's collections as its header menu lists them (empty while the menu loads or when it has none). */
export function useV2Collections(): MenuLink[] {
  const { marketId } = useMarket();
  const { headerNav } = useNavigation(marketId || undefined);
  return useMemo(() => collectionLinksFromMenu(menuItemsFromNav(headerNav)), [headerNav]);
}
