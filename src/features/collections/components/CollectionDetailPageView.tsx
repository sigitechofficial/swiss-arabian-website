"use client";

import { useEffect, useMemo } from "react";
import { rememberBrowsedCollection } from "@/features/merchandising/utils/browsedCollection";
import { ProductCatalogView } from "@/features/catalog/components/ProductCatalogView";
import type { CatalogCollection, ProductListResult } from "@/features/catalog/api/catalog.service";
import { useCatalogPlp } from "@/features/catalog/hooks/useCatalogPlp";
import { collectionDefaultSort, type CatalogListingQuery } from "@/features/catalog/types/catalogFacets";
import { metafieldMediaUrl } from "@/features/catalog/utils/collectionMetafields";
import { useMarketDocument } from "@/features/catalog/hooks/useMarketDocument";
import { catalogKeys, fetchCollectionBySlug } from "@/features/catalog/api/catalog.service";
import { usePromotionPreview } from "@/features/promotions/utils/usePromotionPreview";
import { ShopCollectionMoreDetails } from "@/features/catalog/components/moreDetails/ShopMoreDetails";
import { moreDetailsFields } from "@/features/catalog/utils/storefrontMetafields";

/** Slugs the collections API doesn't carry — these read the full catalog. */
const CATALOG_FALLBACK_SLUGS = new Set(["minis", "bundles"]);

export function CollectionDetailPageView({
  slug,
  listingQuery: addressQuery,
  collection: serverCollection,
  initialListing,
  initialZoneCode,
}: {
  slug: string;
  listingQuery: CatalogListingQuery;
  collection: CatalogCollection | null;
  initialListing?: ProductListResult | null;
  /** Market the server loaded `initialListing` for. */
  initialZoneCode?: string | null;
}) {
  const usingFallback = CATALOG_FALLBACK_SLUGS.has(slug);
  // Discount preview from the admin: the page copy is cached, so load the banner fresh.
  const preview = usePromotionPreview();
  // Prerendered for the default market: another market shows its own banner and text.
  const { data: collection } = useMarketDocument({
    server: serverCollection,
    serverZoneCode: initialZoneCode,
    queryKey: (zone) =>
      preview
        ? [...catalogKeys.collection(slug, zone), "promotion-preview", preview]
        : catalogKeys.collection(slug, zone),
    fetch: (market) => fetchCollectionBySlug(slug, market.zoneCode, market),
    fetchWhenMissing: false,
    live: Boolean(preview),
  });

  const defaultSort = collectionDefaultSort(collection);
  const listingQuery = { ...addressQuery, sort: addressQuery.sort ?? defaultSort };
  const { products, facets, pagination, serverFiltered, loading, updating, hasNextPage, isFetchingNextPage, fetchNextPage, loadFailed, retry } = useCatalogPlp(
    {
      kind: "collection",
      slug,
      fallbackToProducts: usingFallback,
    },
    listingQuery,
    initialListing,
    initialZoneCode,
  );

  useEffect(() => {
    if (collection?.slug && collection.name) {
      rememberBrowsedCollection({ slug: collection.slug, name: collection.name });
    }
  }, [collection?.slug, collection?.name]);

  // Website-visible fields without a layout of their own (UAE-G1145).
  const moreDetails = useMemo(() => moreDetailsFields(collection?.metafields, "COLLECTION"), [collection?.metafields]);

  const metafieldImage = metafieldMediaUrl(
    collection?.customMetafields?.collection_banner,
  );
  const apiImage = collection?.image?.trim() ? collection.image : null;
  // The imported banner (per language, desktop + mobile) wins.
  const heroImage = apiImage ?? metafieldImage;

  const banner = collection
    ? {
        // The store's page heading (e.g. "Perfume Bundles"), else the name.
        title: collection.heading || collection.name,
        description: collection.description,
        ...(heroImage
          ? {
              image: heroImage,
              imageAlt: collection.imageAlt,
              mobileImage: apiImage ? (collection.imageMobile ?? null) : null,
              size: apiImage
                ? {
                    width: collection.imageWidth ?? null,
                    height: collection.imageHeight ?? null,
                    mobileWidth: collection.imageMobileWidth ?? null,
                    mobileHeight: collection.imageMobileHeight ?? null,
                  }
                : null,
              // Store banners are wide artwork: shown full width, never cropped.
              wide: Boolean(apiImage),
              // Phone / tablet / desktop art per slide; 2+ slides show as a slideshow.
              slides: apiImage ? (collection.slides ?? []) : [],
            }
          : {}),
      }
    : null;

  return (
    <ProductCatalogView
      slug={slug}
      products={products}
      banner={banner}
      introAtEnd
      listingQuery={listingQuery}
      defaultSort={defaultSort}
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
      details={moreDetails.length ? <ShopCollectionMoreDetails fields={moreDetails} /> : null}
    />
  );
}
