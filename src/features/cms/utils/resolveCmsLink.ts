import type { CmsLink } from "../types/cmsHome.types";

const UNSAFE_SCHEME = /^(javascript|data|vbscript):/i;

export type CmsLinkContext = {
  /** categoryId → slug */
  categorySlugs?: Record<string, string>;
  /** productId → slug */
  productSlugs?: Record<string, string>;
  /** collectionId → slug */
  collectionSlugs?: Record<string, string>;
};

function sanitizeInternalPath(path: string): string | null {
  const trimmed = path.trim();
  // A section on the same page ("#story", the built-in hero's second button).
  if (/^#[A-Za-z][\w-]*$/.test(trimmed)) return trimmed;
  if (!trimmed.startsWith("/")) return null;
  if (trimmed.startsWith("//")) return null;
  if (UNSAFE_SCHEME.test(trimmed)) return null;
  return trimmed;
}

function sanitizeExternalUrl(url: string): string | null {
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * A path typed in the admin (e.g. a tile's "/collections/for-him"): kept only when it stays on
 * this website, like an INTERNAL_PATH link (UAE-G538).
 */
export function resolveSitePath(path: string | null | undefined): string | null {
  return path ? sanitizeInternalPath(path) : null;
}

/**
 * Resolve a typed CMS link to a storefront href.
 * Returns null for NONE / missing / unsafe destinations, and for a product, collection or category
 * whose page address is unknown (C63): no button rather than a generic list page.
 */
export function resolveCmsLink(
  link: CmsLink | null | undefined,
  ctx: CmsLinkContext = {},
): string | null {
  if (!link || link.type === "NONE") return null;

  // The backend's address for this market wins (C63); it is a site path, checked like one.
  if (link.type === "PRODUCT" || link.type === "COLLECTION" || link.type === "CATEGORY") {
    const served = link.href ? sanitizeInternalPath(link.href) : null;
    if (served) return served;
  }

  switch (link.type) {
    case "INTERNAL_PATH":
      return link.url ? sanitizeInternalPath(link.url) : null;
    case "EXTERNAL_URL":
      return link.url ? sanitizeExternalUrl(link.url) : null;
    case "PRODUCT": {
      const id = link.referenceId?.trim();
      if (!id) return null;
      const slug = ctx.productSlugs?.[id];
      return slug ? `/products/${encodeURIComponent(slug)}` : null;
    }
    case "COLLECTION": {
      const id = link.referenceId?.trim();
      if (!id) return null;
      const slug = ctx.collectionSlugs?.[id];
      return slug ? `/collections/${encodeURIComponent(slug)}` : null;
    }
    case "CATEGORY": {
      const id = link.referenceId?.trim();
      if (!id) return null;
      const slug = ctx.categorySlugs?.[id];
      return slug ? `/categories/${encodeURIComponent(slug)}` : null;
    }
    default:
      return null;
  }
}

export function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}
