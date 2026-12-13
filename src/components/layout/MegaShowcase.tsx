"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { m, type Variants } from "framer-motion";
import { hasProductPrice } from "@/features/catalog/utils/productPrice";
import type { ChromeMega } from "@/features/home/constants/chromeNav";
import type { MegaProduct } from "@/features/home/constants/megaProducts";
import { MENU_SHOWCASE_IMAGE_WIDTH, useMenuShowcase } from "./useMenuShowcase";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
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

function ProductTile({ product }: { product: MegaProduct }) {
  return (
    <LocaleLink className={megaProd} href={`/products/${product.slug}`}>
      <span className={megaProdMedia}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image}
          alt={product.name}
          width={MENU_SHOWCASE_IMAGE_WIDTH}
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
          <ShopperPrice product={product} className="ms-[6px]" />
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
  // The same products as the phone menu's category panel (useMenuShowcase).
  const { products: live, waiting } = useMenuShowcase(item.href, MEGA_PRODUCT_COUNT);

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
