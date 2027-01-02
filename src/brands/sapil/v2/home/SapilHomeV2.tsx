import { resolveServerCatalogMarket } from "@/lib/seo/catalogPage";
import { V2_PRODUCTS, V2_SET_SLUG } from "./homeV2Data";
import { loadV2Products } from "../shared/loadV2Products";
import { HomeV2Client } from "./HomeV2Client";
import type { CmsHomeInitial } from "@/features/cms/hooks/usePublishedHome";
import { designSlug } from "../shared/loadV2Products";
import { cmsSlugs } from "./cmsLanding";

/**
 * Sapil v2 landing page (Website → Page designs → Home → Design 2; owner 2026-12-30): the design
 * "Sapil UAE | Fragrances for every mood, every moment", drawn exactly, with our catalogue's names,
 * prices and stock and the admin homepage's collections, best sellers and moods (cmsLanding.ts) (the market's delivery and return values are read in the browser, HomeV2Client).
 */
export async function SapilHomeV2({ home }: { home?: CmsHomeInitial | null } = {}) {
  const market = await resolveServerCatalogMarket();
  // The admin's homepage sections (collections, best sellers, moods) show in the v2 layout: their products'
  // prices and stock are read with the design's own bottles.
  const extra = cmsSlugs(home?.data.sections).map(designSlug);
  const products = await loadV2Products(market.zoneCode || null, [...new Set([...V2_PRODUCTS.map((p) => p.slug), V2_SET_SLUG, ...extra])]);
  return <HomeV2Client products={products} home={home ?? null} />;
}
