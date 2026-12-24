"use client";

import { CatalogProductCard } from "@/features/catalog/components/catalog/CatalogProductCard";
import { related, relatedGrid, relatedHead, relatedTitle } from "@/styles/pdpChrome";
import { pageContainer } from "@/styles/siteChrome";
import { useRecentlyViewedProducts } from "../hooks/useRecentlyViewedProducts";
import { useCardOffers } from "../hooks/useCardOffers";
import { railHeading } from "../hooks/useEmptyBagRecovery";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/** Swiss Arabian's "Recently viewed" row on the product page (data: useRecentlyViewedProducts). */
export function RecentlyViewed({ excludeProductId }: { excludeProductId: string }) {
  const t = useShopCopy();
  const { products, heading } = useRecentlyViewedProducts(excludeProductId);
  const cardOffer = useCardOffers(products.map((product) => product.id));
  if (products.length === 0) return null;

  return (
    <section className={related} aria-labelledby="recently-viewed-heading">
      <div className={pageContainer}>
        <div className={relatedHead}>
          <h2 className={relatedTitle} id="recently-viewed-heading">
            {heading ? railHeading(heading) : t("promo.recentlyViewed")}
          </h2>
        </div>
        <ul className={relatedGrid} role="list">
          {products.map((product) => (
            <CatalogProductCard key={product.id} product={product} dense={false} {...cardOffer(product.id)} />
          ))}
        </ul>
      </div>
    </section>
  );
}
