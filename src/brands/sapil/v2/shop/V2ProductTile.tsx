"use client";

import { MediaImage } from "@/components/ui/MediaImage";
import { CardRating } from "@/features/catalog/components/CardRating";
import { useLoadedImages } from "@/features/catalog/hooks/useLoadedImages";
import type { ProductSummary } from "@/features/catalog/types/product";
import { AddToBagButton, type AddToBagButtonClasses } from "@/features/home/components/landing/AddToBagButton";
import { hoverImageUrl } from "@/features/home/utils/stripImages";
import { useProductDisplayPrice, useProductOffer } from "@/features/promotions/hooks/useProductDisplayPrice";
import { offerLineForCard } from "@/features/promotions/types/discovery";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink } from "../../components/shared/SapilLink";
import { toSapilCardModel } from "../../components/product/productCardModel";
import { useCardFactWords } from "../../components/product/SapilProductCard";
import { SapilWishlistButton } from "../../components/product/SapilWishlistButton";
import { SapilStockAlert } from "../../components/product-page/SapilStockAlert";
import { V2Price } from "../shared/V2Price";

/** Grid columns: 4 → 3 (≤1100px) → 2 (≤760px), inside the 1320px v2 wrap. */
export const V2_TILE_SIZES = "(max-width: 760px) 50vw, (max-width: 1100px) 33vw, 320px";

/** The card button in the v2 look (v2Shop.css `.v2-pc .qa`). */
const V2_ADD_CLASSES: AddToBagButtonClasses = {
  add: "v2-btn qa",
  labelLong: "ql",
  labelShort: "qs",
  qty: "qa qq",
  qtyButton: "qb",
  qtyValue: "qv",
};

/**
 * A v2 product tile (the landing's square mist frame). It shows everything Design 1's card shows, in the v2 look
 * (owner 2027-01-02: "missing ratings, family, EDP / sex / ml"): the product's second photo on hover, wishlist (no
 * quick view on v2), the facts line (kind · who it is for · size · family) with the stars, name, this shopper's price
 * (D56), the running offer, Add to bag (then − count +) and, when sold out, the back-in-stock alert.
 */
export function V2ProductTile({ product, priority = false, sizes = V2_TILE_SIZES, facts }: { product: ProductSummary; priority?: boolean; sizes?: string; facts?: string | null }) {
  const t = useSapilCopy();
  const locale = useShopLocale();
  const price = useProductDisplayPrice(product);
  const model = toSapilCardModel(product, t, locale, price);
  const soldOut = model.outOfStock || model.unavailable;
  // The same facts and offer as Design 1's card (useCardFactWords, offerLineForCard); a caller may pass its own line.
  const factWords = useCardFactWords(product);
  const factLine = facts ?? (factWords.length ? factWords.join(" · ") : null);
  const offer = offerLineForCard(useProductOffer(product.id), product.markdown ?? null);
  const hover = hoverImageUrl(product);
  const loaded = useLoadedImages([hover], { hoverOnly: true });
  const showHover = hover != null && loaded.has(hover);
  const rated = Boolean(product.rating && product.rating.count > 0);
  return (
    <article className="v2-pc">
      <div className="pw">
        <SapilLink href={model.href} className={showHover ? "pi hv" : "pi"} aria-label={model.name} tabIndex={-1}>
          {model.image ? <MediaImage src={model.image} alt={model.name} fill sizes={sizes} priority={priority} /> : null}
          {showHover ? <MediaImage src={hover} alt="" fill sizes={sizes} className="p2" /> : null}
          {soldOut ? (
            <span className="tag">{t("shopV2.soldOut")}</span>
          ) : model.discountPercent ? (
            <span className="tag ink">{t("shopV2.percentOff", { percent: model.discountPercent })}</span>
          ) : null}
        </SapilLink>
        <div className="pa">
          {/* No quick view on v2 (owner 2027-01-02): the tile's hover shows the second photo, the page the rest. */}
          <SapilWishlistButton productId={product.id} name={model.name} />
        </div>
        {/* The site's one card button (as Swiss Arabian): Add to bag, then − count + once it is in the bag. */}
        {soldOut ? null : <AddToBagButton product={product} classes={V2_ADD_CLASSES} />}
      </div>
      {factLine || rated ? (
        <div className="pf">
          {factLine ? <span className="pfw">{factLine}</span> : <span />}
          <CardRating rating={product.rating} />
        </div>
      ) : null}
      <div className="pm">
        <h3>
          <SapilLink href={model.href}>{model.name}</SapilLink>
        </h3>
        <V2Price product={product} />
      </div>
      {offer && !soldOut ? (
        <p className="po" title={offer.title ?? offer.badge ?? undefined}>
          <bdi>{offer.badge}</bdi>
        </p>
      ) : null}
      {model.outOfStock && !model.unavailable ? <SapilStockAlert compact product={product} className="ps" /> : null}
    </article>
  );
}
