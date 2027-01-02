import { brandLinkEnabled } from "@/lib/brand/features";
import { buildPageDesigns, type PageKey } from "@/lib/site/pageDesigns.core";
import type { SitePageListItem } from "../api/sitePages.service";

/**
 * The market's page for a fixed site address among its Pages & policies:
 * the preferred handles in order, then any page whose handle starts with the
 * prefix (stores renamed them, e.g. Qatar's `faqs-1`). Null when none.
 */
export function pickMarketPage(
  pages: readonly SitePageListItem[],
  preferred: readonly string[],
  prefix?: string,
): SitePageListItem | null {
  const own = pages.filter((page) => page.kind === "PAGE");
  for (const handle of preferred) {
    const match = own.find((page) => page.handle === handle);
    if (match) return match;
  }
  if (!prefix) return null;
  return (
    own
      .filter((page) => page.handle.startsWith(prefix))
      .sort((a, b) => a.handle.localeCompare(b.handle))[0] ?? null
  );
}

/** The market's FAQ: `faqs`, `faq`, then any `faq…` page. */
export function pickFaqPage(pages: readonly SitePageListItem[]) {
  return pickMarketPage(pages, ["faqs", "faq"], "faq");
}

/** The market's brand story: `our-story`, `our-story-1`, `about-us`, `about`. */
export function pickStoryPage(pages: readonly SitePageListItem[]) {
  return pickMarketPage(
    pages,
    ["our-story", "our-story-1", "about-us", "about"],
    "our-story",
  );
}

/** The market's store list: `store-locator`, `stores`, `our-stores`, then any `store…` page. */
export function pickStoresPage(pages: readonly SitePageListItem[]) {
  return pickMarketPage(
    pages,
    ["store-locator", "stores", "our-stores", "locator"],
    "store",
  );
}

const CATALOGUE_HANDLES = ["download-product-catalogue", "product-catalogue", "catalogue", "catalog"];

/** The market's product catalogue page: `download-product-catalogue`, `product-catalogue`, `catalogue`. */
export function isCatalogueHandle(handle: string): boolean {
  return CATALOGUE_HANDLES.includes(handle);
}

export function pickCataloguePage(pages: readonly SitePageListItem[]) {
  return pickMarketPage(pages, CATALOGUE_HANDLES);
}

/**
 * The market's contact page (UAE-G832): `contact-us`, `contact`, then any `contact…` page. Shown
 * at /contact under the market's customer-care channels.
 */
export function pickContactPage(pages: readonly SitePageListItem[]) {
  return pickMarketPage(pages, ["contact-us", "contact", "contact-us-1"], "contact");
}

/** A page address that is a contact page by its handle (contact, contact-us, contact-us-1, …). */
export function isContactHandle(handle: string): boolean {
  return /^contact(?:-|$)/.test(handle);
}

/** The two built-in forms' addresses, and the text page that shows there for a brand without a design of its own for it. */
export const FORM_PAGES = {
  "join-our-team": { path: "/join-our-team", handle: "join-our-team" },
  "sales-partner": { path: "/become-a-sales-partner", handle: "become-a-sales-partner" },
} as const satisfies Partial<Record<PageKey, { path: string; handle: string }>>;

/** The brand shows "Join our team" / "Become a sales partner" as its own text page (Sapil), not in a page design (Swiss Arabian). */
export function isTextFormPage(key: PageKey): key is keyof typeof FORM_PAGES {
  return key in FORM_PAGES && !buildPageDesigns()[key]?.includes(2);
}

/**
 * The fixed site address that shows this page, when the page is the market's
 * FAQ, story or store list (e.g. Qatar's `faqs-1` is shown at /faq). Its own
 * /pages/… address then redirects there, so the text has one address.
 */
export function fixedPathForPage(
  pages: readonly SitePageListItem[],
  handle: string,
): string | null {
  const pickers: Array<[string, typeof pickFaqPage]> = [
    ["/faq", pickFaqPage],
    ["/our-story", pickStoryPage],
    ["/store-locator", pickStoresPage],
    ["/contact", pickContactPage],
  ];
  for (const [path, pick] of pickers) {
    // A section the brand has switched off (e.g. no store locator) keeps the page at /pages/….
    if (!brandLinkEnabled(path)) continue;
    if (pick(pages)?.handle === handle) return path;
  }
  for (const key of Object.keys(FORM_PAGES) as Array<keyof typeof FORM_PAGES>) {
    if (FORM_PAGES[key].handle === handle && isTextFormPage(key)) return FORM_PAGES[key].path;
  }
  return null;
}
