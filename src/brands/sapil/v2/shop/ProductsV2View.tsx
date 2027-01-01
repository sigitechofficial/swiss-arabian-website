"use client";

import { useSearchParams } from "next/navigation";
import { productsListingMode, useUrlListingQuery } from "@/features/catalog/hooks/useUrlListingQuery";
import type { ProductListResult } from "@/features/catalog/api/catalog.service";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useProductListEvents } from "@/lib/analytics/useProductListEvents";
import type { CatalogListingQuery } from "@/features/catalog/types/catalogFacets";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink } from "../../components/shared/SapilLink";
import { InfiniteMore } from "../../components/catalog/InfiniteMore";
import { useSapilListing } from "../../components/catalog/useSapilListing";
import { SapilShopView } from "../../pages/catalog/SapilListingViews";
import { V2ProductTile } from "./V2ProductTile";
import { V2ShopFrame } from "./V2ShopFrame";
import { V2Toolbar } from "./V2Toolbar";

const NO_PRODUCTS: ProductSummary[] = [];

type ListingProps = {
  listingQuery: CatalogListingQuery;
  initialListing?: ProductListResult | null;
  initialZoneCode?: string | null;
};

/**
 * Sapil v2 all products (Website → Page designs → Products → Design 2): the shop's one listing (`useSapilListing`:
 * products, filters, sort, infinite pages, the address) drawn in the v2 pattern. A price edit (`?under=`) or an
 * offer's list (`?offer=`) keeps Design 1, whose pages are built around them.
 */
export function ProductsV2View({ listingQuery, initialListing, initialZoneCode }: ListingProps) {
  const t = useSapilCopy();
  const mode = productsListingMode(null, initialListing);
  const listing = useSapilListing({
    source: mode.source,
    listingQuery,
    initialListing: mode.initialListing,
    initialZoneCode,
    keep: mode.keep,
  });
  const onProductClick = useProductListEvents(
    listing.loading ? null : { id: "products", name: t("shopV2.shopAllTitle") },
    listing.products ?? NO_PRODUCTS,
  );
  return (
    <V2ShopFrame>
      <div className="v2-wrap">
        <ol className="v2-crumbs">
          <li>
            <SapilLink href="/">{t("shopV2.home")}</SapilLink>
          </li>
          <li aria-current="page">{t("shopV2.shopAllTitle")}</li>
        </ol>
      </div>
      <section className="v2-band v2-ctr v2-cl-head">
        <h1 className="v2-h1 v2-rv">{t("shopV2.shopAllTitle")}</h1>
        <p className="v2-sub v2-rv">{t("shopV2.shopAllSub")}</p>
      </section>
      <div className="v2-wrap v2-pl">
        <V2Toolbar {...listing.toolbar} />
        <section aria-label={t("catalog.productsLabel")} id="products" className="v2-pl-grid" onClickCapture={onProductClick}>
          {listing.loading && !listing.products?.length ? (
            <div className="v2-grid" aria-busy="true" aria-label={t("common.loading")}>
              {Array.from({ length: 8 }, (_, i) => (
                <span key={i} className="v2-pc-ghost" />
              ))}
            </div>
          ) : listing.loadFailed ? (
            <div className="v2-state" role="alert">
              <h2 className="v2-ttl">{t("shopV2.loadFailedTitle")}</h2>
              <p>{t("common.loadFailed")}</p>
              <button type="button" className="v2-btn" onClick={listing.retry}>
                {t("common.tryAgain")}
              </button>
            </div>
          ) : !listing.products?.length ? (
            <div className="v2-state">
              <h2 className="v2-ttl">{listing.hasFilters ? t("shopV2.noMatchTitle") : t("shopV2.emptyTitle")}</h2>
              <p>{listing.hasFilters ? t("shopV2.noMatchText") : t("shopV2.emptyText")}</p>
              {listing.hasFilters ? (
                <button type="button" className="v2-btn ol" onClick={listing.toolbar.onClearAll}>
                  {t("shopV2.clearAll")}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="v2-grid">
              {listing.products.map((p, i) => (
                <V2ProductTile key={p.id} product={p} priority={i < 4} />
              ))}
            </div>
          )}
          <InfiniteMore hasNext={listing.hasNextPage} loading={listing.isFetchingNextPage} nextHref={listing.nextHref} onLoadMore={listing.fetchNextPage} />
        </section>
      </div>
    </V2ShopFrame>
  );
}

/** The all-products page from the address (?sort, filters); `?under=` and `?offer=` go to Design 1's views. */
export function ProductsV2ViewFromUrl({
  serverPage,
  initialListing,
  ...props
}: Omit<ListingProps, "listingQuery"> & { serverPage: number }) {
  const { listingQuery, useServerListing, offerCode } = useUrlListingQuery(serverPage);
  const under = Number(useSearchParams()?.get("under") ?? "");
  const priceEdit = Number.isFinite(under) && under > 0 ? under : undefined;
  if (offerCode || priceEdit != null) {
    return (
      <SapilShopView
        {...props}
        listingQuery={listingQuery}
        priceEdit={priceEdit}
        offerCode={offerCode}
        initialListing={useServerListing && priceEdit == null ? initialListing : null}
      />
    );
  }
  return <ProductsV2View {...props} listingQuery={listingQuery} initialListing={useServerListing ? initialListing : null} />;
}
