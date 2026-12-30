import { getMarketReturnsPolicy } from "@/features/afterSales/api/afterSales.service";
import { afterSalesCopyText } from "@/features/afterSales/utils/afterSalesCopy";
import { fetchSupportContact } from "@/features/support/api/supportContact.service";
import type { Translator } from "@/lib/i18n/messages";
import { loadServerMarkets } from "@/lib/seo/serverMarket";
import { fetchSitePages, type MarketPolicies } from "../api/sitePages.service";
import { estimatorMethod, type D2EstimatorMethod } from "./estimatorMethod";
import { afterSalesMark } from "./afterSalesMarks";
import type { D2Rule } from "./D2PolicySections";

/**
 * The market's place in the page's language, for "(UAE time)": the market's own name (Admin →
 * Markets) on English pages, as the design writes it; the country's name in other languages,
 * since the market name is kept in English. Null when neither is known.
 */
export function marketPlaceName(
  market: { name?: string | null; countryCode?: string | null } | null,
  locale: string,
): string | null {
  if (!market) return null;
  const name = market.name?.trim() || null;
  if (locale.split("-")[0] === "en" || !market.countryCode) return name;
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(market.countryCode.toUpperCase()) ?? name;
  } catch {
    return name;
  }
}

const POLICY_ORDER = ["EXCHANGE", "SHIPPING", "REFUND", "TERMS", "PRIVACY"] as const;

/**
 * What a Design 2 policy reads from the market's own settings, so nothing is typed twice:
 * After-sales rules (worded in the page's language), delivery methods (Market → Shipping), the
 * WhatsApp link (customer care) and the market's other policies with their own titles. A part
 * that fails to load is left out, never guessed.
 */
export async function loadD2PolicyData(input: {
  zoneCode: string;
  locale: string;
  t: Translator;
  path: string;
  marketPolicies: MarketPolicies;
}): Promise<{
  rules: D2Rule[];
  delivery: { methods: D2EstimatorMethod[]; currencyCode: string | null; place: string | null } | null;
  otherPolicies: Array<{ path: string; title: string }>;
  whatsappUrl: string | null;
}> {
  const { zoneCode, locale, t, path, marketPolicies } = input;
  const [policy, markets, contact, pages] = await Promise.all([
    getMarketReturnsPolicy(zoneCode).catch(() => null),
    loadServerMarkets(),
    fetchSupportContact(zoneCode, locale).catch(() => null),
    fetchSitePages(zoneCode).catch(() => []),
  ]);
  const rules: D2Rule[] = (policy?.items ?? []).map((item) => ({
    key: item.key,
    text: afterSalesCopyText(item, t, locale),
    mark: afterSalesMark(item),
  }));
  const market = markets?.markets.find((item) => item.zoneCode === zoneCode) ?? null;
  const methods = [market?.delivery?.standard, market?.delivery?.express]
    .map((method) => estimatorMethod(method, locale, market?.delivery?.closedDays))
    .filter((method): method is D2EstimatorMethod => Boolean(method));
  const base = locale.split("-")[0];
  const otherPolicies = POLICY_ORDER.flatMap((type) => {
    const target = marketPolicies[type];
    if (!target || target === path) return [];
    const listed = pages.find((page) => page.path === target);
    const title = listed?.titles[locale] ?? listed?.titles[base] ?? listed?.titles.en;
    return title ? [{ path: target, title }] : [];
  });
  return {
    rules,
    delivery: methods.length
      ? { methods, currencyCode: market?.delivery?.currencyCode ?? null, place: marketPlaceName(market, locale) }
      : null,
    otherPolicies,
    whatsappUrl: contact?.whatsappUrl ?? null,
  };
}
