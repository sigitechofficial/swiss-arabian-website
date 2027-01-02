"use client";

import { useStorefrontMarkets } from "@/features/markets/hooks/useStorefrontMarkets";
import { marketDisplayName } from "@/features/markets/utils/countryMarketSuggestion";
import { useCataloguePath } from "@/features/site-pages/hooks/useCataloguePath";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useBrandName } from "@/lib/storefront/StorefrontHostProvider";
import { useSapilCopy } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { SapilLink } from "../../components/shared/SapilLink";
import { V2_ASSETS } from "../home/homeV2Data";
import { V2PreviewLinks } from "../shop/V2PreviewLinks";

/** A market's name for the v2 design's pills: the one shoppers read everywhere, in the page's language (889). */
export function useV2MarketName() {
  const locale = useShopLocale();
  return (market: Parameters<typeof marketDisplayName>[0]) => marketDisplayName(market, locale);
}

/**
 * The v2 footer (the landing design's own): brand words and markets, shop, care and policy links, the big logo.
 * Every v2 page draws it (inside a `.sv2` root, which carries its look). `logoId` lets the landing animate the logo.
 */
export function V2Footer({ logoId }: { logoId?: string }) {
  const t = useSapilCopy();
  const tk = (key: string, values?: Record<string, string | number>) => t(`homeV2.${key}` as SapilCopyKey, values);
  const brandName = useBrandName();
  const markets = useStorefrontMarkets().data?.markets ?? [];
  const marketName = useV2MarketName();
  const cataloguePath = useCataloguePath();
  return (
    <footer className="sv2-foot">
      <div className="fg">
        <div>
          <h4>{tk("footBrand")}</h4>
          <p>{tk("footText")}</p>
          <div className="regions">
            {markets.map((m) => (
              <span key={m.zoneCode}>{marketName(m)}</span>
            ))}
          </div>
        </div>
        <div>
          <h4>{tk("footShop")}</h4>
          <SapilLink href="/products">{tk("footPerfumes")}</SapilLink>
          <SapilLink href="/collections">{t("shopV2.footCollections")}</SapilLink>
          <SapilLink href="/search?q=deodorant">{tk("footDeodorants")}</SapilLink>
          <SapilLink href="/collections/gift-sets">{tk("footGiftsets")}</SapilLink>
        </div>
        <div>
          <h4>{tk("footCare")}</h4>
          <SapilLink href="/contact">{tk("footContact")}</SapilLink>
          <SapilLink href="/track">{tk("footTrack")}</SapilLink>
          <SapilLink href="/policies/shipping-policy">{tk("footShipping")}</SapilLink>
          {cataloguePath ? <SapilLink href={cataloguePath}>{tk("footCatalogue")}</SapilLink> : null}
        </div>
        <div>
          <h4>{tk("footPolicies")}</h4>
          <SapilLink href="/policies/privacy-policy">{tk("footPrivacy")}</SapilLink>
          <SapilLink href="/policies/terms-of-service">{tk("footTerms")}</SapilLink>
          <SapilLink href="/policies/refund-policy">{tk("footReturns")}</SapilLink>
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="bigLogo" id={logoId} src={`${V2_ASSETS}/logo.svg`} alt={brandName} />
      <div className="fb">
        <span>{tk("footCopyright", { year: new Date().getFullYear() })}</span>
        <span>{tk("footTagline")}</span>
      </div>
      <V2PreviewLinks className="v2-prev" />
    </footer>
  );
}
