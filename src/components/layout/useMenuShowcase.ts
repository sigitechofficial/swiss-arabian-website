"use client";

import { useQuery } from "@tanstack/react-query";
import { catalogKeys, fetchCollectionProducts } from "@/features/catalog/api/catalog.service";
import { imagesSettled, useLoadedImages } from "@/features/catalog/hooks/useLoadedImages";
import { concentrationLabel } from "@/features/catalog/constants/catalogProducts";
import type { MegaProduct } from "@/features/home/constants/megaProducts";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { optimizedImageUrl } from "@/lib/images/optimizedImageUrl";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/** CSS width of a showcase picture (desktop `megaProducts`: 9.5rem); the optimiser serves it at 2x. */
export const MENU_SHOWCASE_IMAGE_WIDTH = 152;

function collectionSlug(href: string): string | null {
  const match = href.match(/^\/collections\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * A menu category's featured products: its collection's best sellers whose pictures load, for the
 * desktop mega panel (4) and the phone category panel (2), so both show the same products.
 * `waiting` holds the tiles until the line-up is known (never a flash of other products).
 */
export function useMenuShowcase(href: string, count: number, enabled = true): { products: MegaProduct[]; waiting: boolean } {
  const t = useShopCopy();
  const market = useSelectedCatalogMarket();
  const zoneCode = market?.zoneCode ?? "";
  const slug = collectionSlug(href);

  const liveQuery = useQuery({
    queryKey: [
      ...catalogKeys.collectionProducts(slug ?? "", zoneCode, 1, 8, undefined, {
        page: 1,
        limit: 8,
        sort: "bestselling",
      }),
      market?.salesChannelCode ?? "",
    ],
    queryFn: () => fetchCollectionProducts(slug as string, zoneCode, { page: 1, limit: 8, sort: "bestselling" }, market),
    enabled: enabled && Boolean(slug && market),
    staleTime: 5 * 60_000,
  });

  const candidates = liveQuery.data?.products ?? [];
  // Small resized pictures (C62): the full-size originals took 25 s+ to decode, holding the panel.
  const tileImage = (url: string | null | undefined) => (url ? optimizedImageUrl(url, MENU_SHOWCASE_IMAGE_WIDTH) : url);
  const candidateImages = candidates.map((p) => tileImage(p.imageUrl));
  const loadedImages = useLoadedImages(candidateImages);

  const products: MegaProduct[] = candidates
    .filter((p) => p.imageUrl && loadedImages.has(tileImage(p.imageUrl) as string))
    .slice(0, count)
    .map((p) => ({
      id: p.id,
      name: p.title,
      slug: p.slug,
      price: p.price,
      currency: p.currency,
      markdown: p.markdown ?? null,
      image: tileImage(p.imageUrl) as string,
      // The type, not a cut-off description (C62).
      notes: p.concentration ? concentrationLabel(t, p.concentration) : undefined,
    }));

  const waiting =
    enabled &&
    Boolean(slug) &&
    !liveQuery.isError &&
    (liveQuery.isPending || (products.length < count && !imagesSettled(candidateImages)));

  return { products, waiting };
}
