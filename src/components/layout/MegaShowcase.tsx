"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useQuery } from "@tanstack/react-query";
import { motion, type Variants } from "framer-motion";
import { catalogKeys, fetchCollectionProducts } from "@/features/catalog/api/catalog.service";
import { imagesSettled, useLoadedImages } from "@/features/catalog/hooks/useLoadedImages";
import { stripHtml } from "@/features/catalog/utils/catalogHtml";
import { hasProductPrice } from "@/features/catalog/utils/productPrice";
import type { ChromeMega } from "@/features/home/constants/chromeNav";
import type { MegaProduct } from "@/features/home/constants/megaProducts";
import { cardEyebrow } from "@/features/home/utils/cardEyebrow";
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

function collectionSlug(href: string): string | null {
  const match = href.match(/^\/collections\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function ProductTile({ product }: { product: MegaProduct }) {
  return (
    <LocaleLink className={megaProd} href={`/products/${product.slug}`}>
      <span className={megaProdMedia}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={product.image} alt={product.name} loading="lazy" />
      </span>
      <span className={megaProdName}>{product.name}</span>
      {product.notes ? <span className={megaProdMeta}>{product.notes}</span> : null}
      {hasProductPrice(product) ? (
        <span className={megaProdPrice}>{formatMoney(product.price, product.currency)}</span>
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
  const candidateImages = candidates.map((p) => p.imageUrl);
  const loadedImages = useLoadedImages(candidateImages);

  const live: MegaProduct[] = candidates
    .filter((p) => p.imageUrl && loadedImages.has(p.imageUrl))
    .slice(0, MEGA_PRODUCT_COUNT)
    .map((p) => ({
      id: p.id,
      name: p.title,
      slug: p.slug,
      price: p.price,
      currency: p.currency,
      image: p.imageUrl as string,
      notes: p.subtitle ? cardEyebrow(stripHtml(p.subtitle)) : undefined,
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
      <motion.div className={megaProducts} variants={itemVariants} aria-busy="true">
        {Array.from({ length: MEGA_PRODUCT_COUNT }, (_, i) => (
          <span className={megaProd} key={i} aria-hidden="true">
            <span className={megaProdMediaLoading} />
            <span className={`${megaSkel} ${megaSkelName}`} />
            <span className={megaSkel} />
          </span>
        ))}
      </motion.div>
    );
  }

  // Only the market's real products (those whose images load); none → the
  // promo or nothing. Never sample products.
  const products = live;

  if (products.length) {
    return (
      <motion.div className={megaProducts} variants={itemVariants} role="list">
        {products.slice(0, MEGA_PRODUCT_COUNT).map((product) => (
          <ProductTile key={product.id} product={product} />
        ))}
      </motion.div>
    );
  }

  if (!item.promo) return null;

  return (
    <motion.div className={megaPromo} variants={itemVariants}>
      <div className={item.promo.cover ? `${megaPromoMedia} ${megaPromoMediaCover}` : megaPromoMedia}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.promo.image} alt="" loading="lazy" />
      </div>
      <p className={megaPromoCopy}>{item.promo.copy}</p>
      <LocaleLink className={megaPromoCta} href={item.promo.href}>
        {item.promo.cta}
      </LocaleLink>
    </motion.div>
  );
}
