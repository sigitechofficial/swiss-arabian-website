import { fetchProducts } from "@/features/catalog/api/catalog.service";
import { resolveServerCatalogMarket } from "@/lib/seo/catalogPage";
import { V2_PRODUCTS, V2_SET_SLUG } from "./homeV2Data";
import { HomeV2Client, type V2Product } from "./HomeV2Client";

/** The catalogue pages read to find the page's products (50 a page; the shop has under 200). */
const MAX_PAGES = 4;

async function loadV2Products(zoneCode: string | null): Promise<Record<string, V2Product>> {
  const wanted = new Set([...V2_PRODUCTS.map((p) => p.slug), V2_SET_SLUG]);
  const found: Record<string, V2Product> = {};
  for (let page = 1; page <= MAX_PAGES && Object.keys(found).length < wanted.size; page++) {
    let result;
    try {
      result = await fetchProducts(zoneCode, { page, limit: 50 });
    } catch {
      break;
    }
    for (const p of result.products) {
      if (!wanted.has(p.slug)) continue;
      const was = p.compareAtPrice == null ? null : Number(p.compareAtPrice);
      found[p.slug] = {
        slug: p.slug,
        name: p.title,
        price: p.price ?? null,
        compareAt: was != null && Number.isFinite(was) ? was : null,
        percentOff: p.markdown?.percentOff ?? null,
        currency: p.currency ?? null,
        sellable: Boolean(p.isSellable) && p.inStock !== false,
      };
    }
    if (result.pagination && page >= (result.pagination.totalPages ?? page)) break;
  }
  return found;
}

/**
 * Sapil v2 landing page (Website → Page designs → Home → Design 2; owner 2026-12-30): the design
 * "Sapil UAE | Fragrances for every mood, every moment", drawn exactly, with our catalogue's names,
 * prices and stock (the market's delivery and return values are read in the browser, HomeV2Client).
 */
export async function SapilHomeV2() {
  const market = await resolveServerCatalogMarket();
  const products = await loadV2Products(market.zoneCode || null);
  return <HomeV2Client products={products} />;
}
