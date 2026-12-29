"use client";

import { SizedImage } from "@/components/ui/SizedImage";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import { hasProductPrice } from "@/features/catalog/utils/productPrice";
import { CardScent } from "@/features/home/components/landing/CardScent";
import type { MegaProduct } from "@/features/home/constants/megaProducts";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { titleWords } from "@/lib/i18n/wordCase";
import { cardName, cardPrice } from "@/styles/productCard";
import { menuProd, menuProdLink, menuProdMedia } from "@/styles/siteChrome";
import { MENU_SHOWCASE_IMAGE_WIDTH } from "./useMenuShowcase";

/**
 * A product in the menus (laptop panel and phone panel): the small form of the shop's product card,
 * made of the card's own parts, so a change to the scent line, name, rating or price reaches the
 * menus too (owner, 2026-12-26); only the name is smaller, 12px (owner, 2026-12-29). No heart or Add button: the tile is one link.
 */
export function MenuProductCard({ product, onPick }: { product: MegaProduct; onPick?: () => void }) {
  return (
    <li className={menuProd}>
      <LocaleLink className={menuProdLink} href={`/products/${product.slug}`} onClick={onPick}>
        <span className={menuProdMedia}>
          <SizedImage width={MENU_SHOWCASE_IMAGE_WIDTH} src={product.image} alt="" height={190} decoding="async" />
        </span>
        {/* Always there, empty for a product without a scent or stars: the rows of the tiles stay in line. */}
        <CardScent codes={product.fragranceFamilyCodes} rating={product.rating} keepLine firstOnly />
        <span className={`${cardName} text-caption!`}>{titleWords(product.name)}</span>
        <span>
          {hasProductPrice(product) ? (
            <span className={`${cardPrice} block`}>
              <ShopperPrice product={product} showPercent={false} />
            </span>
          ) : null}
        </span>
      </LocaleLink>
    </li>
  );
}
