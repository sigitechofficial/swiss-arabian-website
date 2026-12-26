"use client";

import { useQuery } from "@tanstack/react-query";
import {
  catalogKeys,
  fetchCollectionProducts,
} from "@/features/catalog/api/catalog.service";
import {
  imagesSettled,
  useLoadedImages,
} from "@/features/catalog/hooks/useLoadedImages";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";

/**
 * Homepage strip for one catalog collection.
 *
 * Waits for the selected market, then reads that collection in its own order.
 * Catalog photos that fail to load are dropped. If nothing usable comes back,
 * the strip keeps the hand-picked bottles so the row does not go blank.
 * No collection (null): nothing is asked for and nothing is pending.
 */
export function useHomeCollectionProducts(collection: string | null, limit = 8) {
  const slug = collection ?? "";
  const market = useSelectedCatalogMarket();
  const zoneCode = market?.zoneCode ?? "";
  const filters = { page: 1 as const, limit };

  const query = useQuery({
    queryKey: [
      ...catalogKeys.collectionProducts(slug, zoneCode, 1, limit, undefined, filters),
      market?.salesChannelCode ?? "",
    ],
    queryFn: () => fetchCollectionProducts(slug, zoneCode, filters, market),
    enabled: Boolean(market && slug),
    staleTime: 5 * 60_000,
  });

  const candidates = query.data?.products ?? [];
  const candidateImages = candidates.map((product) => product.imageUrl);
  const loadedImages = useLoadedImages(candidateImages);
  const live: ProductSummary[] = candidates
    .filter((product) => product.imageUrl && loadedImages.has(product.imageUrl))
    .slice(0, limit);

  const imagesReady =
    imagesSettled(candidateImages) || live.length >= limit;

  const pending =
    Boolean(slug) &&
    !query.isError &&
    (!market || query.isPending || (candidates.length > 0 && !imagesReady));

  // Only real products of the market: when the collection is empty or cannot
  // be read, the strip hides itself (never sample products or prices).
  const products = pending ? [] : live;

  return { products, pending, live: !pending && live.length > 0 };
}
