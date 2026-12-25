"use client";

import { RecommendationSection } from "@/components/shared/RecommendationSection";
import type { ReactNode } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { pageContainer } from "@/styles/siteChrome";
import { related as relatedSection, relatedAll, relatedGrid, relatedHead, relatedTitle } from "@/styles/pdpChrome";
import type { CatalogProduct } from "../../constants/catalogProducts";
import { CatalogProductCard } from "../catalog/CatalogProductCard";
import { WishlistStatusScope } from "@/features/wishlist/components/WishlistStatusScope";
import { useCardOffers } from "@/features/promotions/hooks/useCardOffers";

type PdpRelatedRailProps = {
  id: string;
  heading: ReactNode;
  seeAllHref: string;
  products: CatalogProduct[];
  /** Report value for this rail (product recommendation reports). */
  surface: string;
};

export function PdpRelatedRail({
  id,
  heading,
  seeAllHref,
  products,
  surface,
}: PdpRelatedRailProps) {
  const t = useShopCopy();
  const cardOffer = useCardOffers(products.map((item) => item.id));
  if (!products.length) return null;

  return (
    <RecommendationSection surface={surface} products={products} className={relatedSection} aria-labelledby={id}>
      <div className={pageContainer}>
        <div className={relatedHead}>
          <p className={relatedTitle} id={id}>
            {heading}
          </p>
          <LocaleLink className={relatedAll} href={seeAllHref}>
            {t("search.seeAll")}
          </LocaleLink>
        </div>
        <ul className={relatedGrid} role="list">
          <WishlistStatusScope>
            {products.map((item) => (
              <CatalogProductCard key={item.id} product={item} {...cardOffer(item.id)} />
            ))}
          </WishlistStatusScope>
        </ul>
      </div>
    </RecommendationSection>
  );
}
