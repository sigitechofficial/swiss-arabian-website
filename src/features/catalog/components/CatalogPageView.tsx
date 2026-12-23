"use client";

import { ProductCatalogView } from "./ProductCatalogView";
import { useCatalogPlp } from "../hooks/useCatalogPlp";
import { productsListingMode } from "../hooks/useUrlListingQuery";
import { OfferListHeader, offerListBanner } from "./OfferListHeader";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useOfferListTitle } from "../hooks/useOfferListTitle";
import { OfferUnavailableView } from "./OfferUnavailableView";
import type { CatalogListingQuery } from "../types/catalogFacets";
import type { ProductListResult } from "../api/catalog.service";

/**
 * All fragrances — `GET /storefront/catalog/products` with listing facets. With `offerCode` (O5,
 * `/products?offer=<code>`): the same listing over an offer's own products, under its header.
 */
export function CatalogPageView({
  listingQuery,
  initialListing,
  initialZoneCode,
  offerCode = null,
}: {
  listingQuery: CatalogListingQuery;
  /** O5: the offer whose products this listing shows. */
  offerCode?: string | null;
  /** Products the server already rendered (crawlable). */
  initialListing?: ProductListResult | null;
  initialZoneCode?: string | null;
}) {
  const copy = useShopCopy();
  const mode = productsListingMode(offerCode, initialListing);
  const { products, facets, pagination, serverFiltered, loading, updating, hasNextPage, isFetchingNextPage, fetchNextPage, loadFailed, retry, offer, offerEnded, offerUnavailable } = useCatalogPlp(
    mode.source,
    listingQuery,
    mode.initialListing,
    initialZoneCode,
  );

  useOfferListTitle(offerCode ? offer?.publicTitle : null);

  if (offerCode && offerEnded) return <OfferUnavailableView unavailable={offerUnavailable} />;

  return (
    <>
      {offerCode ? <OfferListHeader offer={offer} /> : null}
      <ProductCatalogView
      keep={mode.keep}
      // O5: the listing's own banner says the offer (one heading; the breadcrumb follows it).
      banner={offer ? offerListBanner(offer, copy("browseAll")) : undefined}
      products={products}
      listingQuery={listingQuery}
      facets={facets}
      pagination={pagination}
      serverFiltered={serverFiltered}
      loading={loading}
      updating={updating}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      onLoadMore={fetchNextPage}
      loadFailed={loadFailed}
      onRetry={retry}
    />
    </>
  );
}
