"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useQuery } from "@tanstack/react-query";
import { m, type Variants } from "framer-motion";
import {
  catalogKeys,
  fetchCollectionProducts,
} from "@/features/catalog/api/catalog.service";
import {
  imagesSettled,
  useLoadedImages,
} from "@/features/catalog/hooks/useLoadedImages";
import { hasProductPrice } from "@/features/catalog/utils/productPrice";
import type { ChromeMega } from "@/features/home/constants/chromeNav";
import type { MegaProduct } from "@/features/home/constants/megaProducts";
import { concentrationLabel } from "@/features/catalog/constants/catalogProducts";
import { optimizedImageUrl } from "@/lib/images/optimizedImageUrl";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { formatMoney } from "@/lib/format/money";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import {
  megaProd,
  megaProdMedia,
  megaProdMediaLoading,
  megaProdMeta,
  megaProdName,
  megaProdPrice,
  megaProducts,
  megaPromo,
  megaPromoCopy,
  megaPromoCta,
  megaPromoMedia,
  megaPromoMediaCover,
  megaSkel,
  megaSkelName,
} from "@/styles/siteChrome";

const MEGA_PRODUCT_COUNT = 4;
/** CSS width of a tile picture (`megaProducts`: 9.5rem); the optimiser serves it at 2x. */
const MEGA_IMAGE_WIDTH = 152;

function collectionSlug(href: string): string | null {
  const match = href.match(/^\/collections\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function ProductTile({ product }: { product: MegaProduct }) {
  return (
    <LocaleLink className={megaProd} href={`/products/${product.slug}`}>
      <span className={megaProdMedia}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image}
          alt={product.name}
          width={MEGA_IMAGE_WIDTH}
          height={190}
          decoding="async"
        />
      </span>
      <span className={megaProdName}>{product.name}</span>
      {product.notes ? (
        <span className={megaProdMeta}>{product.notes}</span>
      ) : null}
      {hasProductPrice(product) ? (
        <span className={megaProdPrice}>
          {formatMoney(product.price, product.currency)}
        </span>
      ) : null}
    </LocaleLink>
  );
}

/**
 * Right-hand side of every mega panel: four product tiles (image, name,
 * notes, price). Live products from the menu's own collection are used when
 * their images actually load; menus whose collection is empty fall back to
 * the hand-picked lineup, so no panel drops to a bare promo banner.
 */
export function MegaShowcase({
  item,
  itemVariants,
}: {
  item: ChromeMega;
  itemVariants: Variants;
}) {
  const t = useShopCopy();
  const market = useSelectedCatalogMarket();
  const zoneCode = market?.zoneCode ?? "";
  const slug = collectionSlug(item.href);

  const liveQuery = useQuery({
    queryKey: [
      ...catalogKeys.collectionProducts(slug ?? "", zoneCode, 1, 8, undefined, {
        page: 1,
        limit: 8,
        sort: "bestselling",
      }),
      market?.salesChannelCode ?? "",
    ],
    queryFn: () =>
      fetchCollectionProducts(
        slug as string,
        zoneCode,
        {
          page: 1,
          limit: 8,
          sort: "bestselling",
        },
        market,
      ),
    enabled: Boolean(slug && market),
    staleTime: 5 * 60_000,
  });

  const candidates = liveQuery.data?.products ?? [];
  // Small resized pictures (C62): the full-size originals took 25 s+ to decode, holding the panel.
  const tileImage = (url: string | null | undefined) =>
    url ? optimizedImageUrl(url, MEGA_IMAGE_WIDTH) : url;
  const candidateImages = candidates.map((p) => tileImage(p.imageUrl));
  const loadedImages = useLoadedImages(candidateImages);

  const live: MegaProduct[] = candidates
    .filter(
      (p) => p.imageUrl && loadedImages.has(tileImage(p.imageUrl) as string),
    )
    .slice(0, MEGA_PRODUCT_COUNT)
    .map((p) => ({
      id: p.id,
      name: p.title,
      slug: p.slug,
      price: p.price,
      currency: p.currency,
      image: tileImage(p.imageUrl) as string,
      // The type, not a cut-off description (C62).
      notes: p.concentration
        ? concentrationLabel(t, p.concentration)
        : undefined,
    }));

  // Hold the tiles until the live lineup is known, so the panel never flashes
  // the fallback products and then swaps them out.
  const waiting =
    Boolean(slug) &&
    !liveQuery.isError &&
    (liveQuery.isPending ||
      (live.length < MEGA_PRODUCT_COUNT && !imagesSettled(candidateImages)));

  if (waiting) {
    return (
      <m.div className={megaProducts} variants={itemVariants} aria-busy="true">
        {Array.from({ length: MEGA_PRODUCT_COUNT }, (_, i) => (
          <span className={megaProd} key={i} aria-hidden="true">
            <span className={megaProdMediaLoading} />
            <span className={`${megaSkel} ${megaSkelName}`} />
            <span className={megaSkel} />
          </span>
        ))}
      </m.div>
    );
  }

  // Only the market's real products (those whose images load); none → the
  // promo or nothing. Never sample products.
  const products = live;

  if (products.length) {
    return (
      <m.div className={megaProducts} variants={itemVariants} role="list">
        {products.slice(0, MEGA_PRODUCT_COUNT).map((product) => (
          <ProductTile key={product.id} product={product} />
        ))}
      </m.div>
    );
  }

  if (!item.promo) return null;

  return (
    <m.div className={megaPromo} variants={itemVariants}>
      <div
        className={
          item.promo.cover
            ? `${megaPromoMedia} ${megaPromoMediaCover}`
            : megaPromoMedia
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.promo.image} alt="" loading="lazy" />
      </div>
      <p className={megaPromoCopy}>{item.promo.copy}</p>
      <LocaleLink className={megaPromoCta} href={item.promo.href}>
        {item.promo.cta}
      </LocaleLink>
    </m.div>
  );
}
