import { fetchProductBySlugOutcome } from "@/features/catalog/api/catalog.service";
import { localePrefixOf } from "@/lib/i18n/localePath";
import { marketPrefixOf, withoutMarketSegment } from "@/lib/site/marketLink";

/** The product handle of a product page (`/products/x`, `/ar/products/x`, under any market), or null. */
export function productSlugOf(pathname: string): string | null {
  const path = withoutMarketSegment(pathname || "/");
  const locale = localePrefixOf(pathname || "/");
  const rest = locale ? path.slice(locale.length + 1) || "/" : path;
  const match = /^\/products\/([^/]+)\/?$/.exec(rest);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

/** The market's home page in the same language: `/~KSA/ar/products/x` → `/~KSA/ar`. */
function homeOf(target: URL): URL {
  const locale = localePrefixOf(target.pathname);
  const home = new URL(target.toString());
  home.pathname = `${marketPrefixOf(target.pathname)}${locale ? `/${locale}` : ""}` || "/";
  home.search = "";
  home.hash = "";
  return home;
}

/**
 * Where a market switch lands. The same page in the other market, except a product the other
 * market does not sell: its home page then, not "Page not found" (QA-43: accepting "Switch to KSA"
 * on a product sold only in the UAE). The product is looked up as the product page does (its
 * handle in any market, QA-31); when the catalogue cannot be asked, the same page is kept.
 */
export async function marketLandingUrl(
  target: string,
  zoneCode: string,
  currentPathname: string,
  lookup: typeof fetchProductBySlugOutcome = fetchProductBySlugOutcome,
): Promise<string> {
  const slug = productSlugOf(currentPathname);
  if (!slug) return target;
  try {
    const { missing } = await lookup(slug, zoneCode);
    if (!missing) return target;
  } catch {
    return target;
  }
  return homeOf(new URL(target)).toString();
}
