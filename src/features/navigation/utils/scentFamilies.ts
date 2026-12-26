import type { NavItem } from "../types/navigation";

/** The collection a menu link opens: linked in the admin, or typed as an address ("/collections/shaghaf"). */
function linkedCollection(item: NavItem): string | null {
  if (item.type === "COLLECTION" && item.slug) return item.slug;
  return /^\/collections\/([^/?#]+)\/?(?:[?#]|$)/.exec(item.href ?? "")?.[1] ?? null;
}

/**
 * The menu's own name for a collection that is a scent family ("Shaghaf"), or null when it is not one.
 * Families are the collections under a menu heading ticked "These are scent families" in the admin
 * (owner, 2026-12-26): the heading's words may be anything, in any language.
 */
export function scentFamilyName(items: readonly NavItem[], collectionSlug: string | null | undefined): string | null {
  if (!collectionSlug) return null;
  for (const item of items) {
    const children = item.children ?? [];
    const family = item.listsScentFamilies
      ? children.find((child) => linkedCollection(child) === collectionSlug)
      : undefined;
    const name = family?.label.trim() || scentFamilyName(children, collectionSlug);
    if (name) return name;
  }
  return null;
}
