import { brandLinkEnabled } from "@/lib/brand/features";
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

/** The market's product catalogue page: `download-product-catalogue`, `product-catalogue`, `catalogue`. */
export function isCatalogueHandle(handle: string): boolean {
  return ["download-product-catalogue", "product-catalogue", "catalogue", "catalog"].includes(handle);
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
  return null;
}
