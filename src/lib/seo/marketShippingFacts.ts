import type { MarketShippingFacts } from "@/features/catalog/types/pdpShipping";
import { fetchMarketPolicies } from "@/features/site-pages/api/sitePages.service";
import { loadServerMarkets } from "./serverMarket";

/**
 * Cash on delivery and the policy pages of a market, for the product page's Shipping tab: in the
 * server's HTML, so the tab and its rows don't appear after loading. A part that can't be read is
 * left out (the browser then asks for it itself).
 */
export async function loadMarketShippingFacts(zoneCode: string | null | undefined): Promise<MarketShippingFacts | null> {
  const code = zoneCode?.trim();
  if (!code) return null;
  const [markets, policies] = await Promise.all([loadServerMarkets(), fetchMarketPolicies(code).catch(() => ({}))]);
  const delivery = markets?.markets.find((market) => market.zoneCode === code)?.delivery;
  return {
    cashOnDelivery: delivery?.cashOnDelivery ?? null,
    currencyCode: delivery?.currencyCode ?? null,
    policies,
  };
}
