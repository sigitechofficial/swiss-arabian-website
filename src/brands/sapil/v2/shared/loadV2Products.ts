import { fetchProducts } from "@/features/catalog/api/catalog.service";
import type { V2Product } from "../home/HomeV2Client";

/** The catalogue pages read to find the page's products (50 a page; the shop has under 200). */
const MAX_PAGES = 4;

/** Our catalogue's name, prices and stock for each slug a v2 page shows, for the request's market. */
export async function loadV2Products(zoneCode: string | null, slugs: readonly string[]): Promise<Record<string, V2Product>> {
  const wanted = new Set(slugs);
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
      found[p.slug] = {
        id: p.id,
        slug: p.slug,
        name: p.title,
        price: p.price ?? null,
        currency: p.currency ?? null,
        markdown: p.markdown ?? null,
        sellable: Boolean(p.isSellable) && p.inStock !== false,
      };
    }
    if (result.pagination && page >= (result.pagination.totalPages ?? page)) break;
  }
  return found;
}

