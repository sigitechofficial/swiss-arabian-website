import { fetchProducts } from "@/features/catalog/api/catalog.service";
import type { V2Product } from "../home/HomeV2Client";

/** The catalogue pages read to find the page's products (50 a page; the shop has under 200). */
const MAX_PAGES = 4;

/**
 * The live shop's own addresses for a design product, where they are not just the design's slug with the shop's
 * usual additions (owner 2027-01-02: on dev, Musk to Dawn is "musk-to-dawn-1", Royale Oud
 * "sapil-royale-oud-unisex-eau-de-parfum-100ml", and Cheeky Cherry Oud is spelt "cheeky-cheery-oud").
 */
const SLUG_ALIASES: Record<string, readonly string[]> = {
  "cheeky-cherry-oud": ["cheeky-cheery-oud"],
  "bound-him": ["bound-men"],
  "rave-him": ["rave-men"],
  "rave-her": ["rave-w"],
  "intense-him": ["intense-m"],
};

/**
 * A catalogue address reduced to the design's form: without the "sapil-" prefix, the "… eau de parfum 100ml (by
 * sapil)" tail, a trailing copy number ("-1") and with hyphens for underscores. Local data uses the design's form;
 * the live shop (dev, production) its imported handles.
 */
export function designSlug(slug: string): string {
  return slug
    .toLowerCase()
    .replace(/_/g, "-")
    .replace(/^sapil-/, "")
    .replace(/-(unisex|men|women)?-?(eau-de-(parfum|toilette)|edp|edt)(-\d+ml)?(-by-sapil)?$/, "")
    .replace(/-\d+(?:ml)-edp$/, "")
    .replace(/-\d+ml$/, "")
    .replace(/-\d+$/, "");
}

/**
 * Our catalogue's name, prices and stock for each product a v2 page shows, for the request's market. Keyed by the
 * design's slug; `slug` in each entry is the product's real address, so links open the right page. An exact address
 * wins over a cleaned-up or aliased one.
 */
export async function loadV2Products(zoneCode: string | null, slugs: readonly string[]): Promise<Record<string, V2Product>> {
  const wanted = new Set(slugs);
  const byAlias = new Map<string, string>();
  for (const [design, aliases] of Object.entries(SLUG_ALIASES)) for (const a of aliases) byAlias.set(a, design);
  const found: Record<string, V2Product> = {};
  const exact = new Set<string>();
  for (let page = 1; page <= MAX_PAGES && exact.size < wanted.size; page++) {
    let result;
    try {
      result = await fetchProducts(zoneCode, { page, limit: 50 });
    } catch {
      break;
    }
    for (const p of result.products) {
      const clean = designSlug(p.slug);
      const key = wanted.has(p.slug) ? p.slug : wanted.has(clean) ? clean : byAlias.get(clean);
      if (!key || !wanted.has(key)) continue;
      const isExact = key === p.slug;
      if (found[key] && (exact.has(key) || !isExact)) continue;
      if (isExact) exact.add(key);
      found[key] = {
        id: p.id,
        slug: p.slug,
        name: p.title,
        price: p.price ?? null,
        currency: p.currency ?? null,
        markdown: p.markdown ?? null,
        sellable: Boolean(p.isSellable) && p.inStock !== false,
        image: p.imageUrl ?? p.imageUrls?.[0] ?? null,
        bottleColor: p.bottleColor ?? null,
      };
    }
    if (result.pagination && page >= (result.pagination.totalPages ?? page)) break;
  }
  return found;
}
