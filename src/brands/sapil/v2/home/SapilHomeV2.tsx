import { resolveServerCatalogMarket } from "@/lib/seo/catalogPage";
import { V2_PRODUCTS, V2_SET_SLUG } from "./homeV2Data";
import { loadV2Products } from "../shared/loadV2Products";
import { HomeV2Client } from "./HomeV2Client";

/**
 * Sapil v2 landing page (Website → Page designs → Home → Design 2; owner 2026-12-30): the design
 * "Sapil UAE | Fragrances for every mood, every moment", drawn exactly, with our catalogue's names,
 * prices and stock (the market's delivery and return values are read in the browser, HomeV2Client).
 */
export async function SapilHomeV2() {
  const market = await resolveServerCatalogMarket();
  const products = await loadV2Products(market.zoneCode || null, [...V2_PRODUCTS.map((p) => p.slug), V2_SET_SLUG]);
  return <HomeV2Client products={products} />;
}
