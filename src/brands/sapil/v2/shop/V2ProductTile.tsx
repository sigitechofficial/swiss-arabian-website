"use client";

import { MediaImage } from "@/components/ui/MediaImage";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink } from "../../components/shared/SapilLink";
import { toSapilCardModel } from "../../components/product/productCardModel";
import { useSapilCardAdd } from "../../components/product/SapilProductCard";
import { V2Price } from "../shared/V2Price";

/** Grid columns: 4 → 3 (≤1100px) → 2 (≤760px), inside the 1320px v2 wrap. */
export const V2_TILE_SIZES = "(max-width: 760px) 50vw, (max-width: 1100px) 33vw, 320px";

/**
 * A v2 product tile (the landing's square mist frame): photo, name, this shopper's price (D56) and an
 * add-to-bag bar on hover (always on touch screens). Adding runs on the shop's one bag (`useAddToCart`).
 */
export function V2ProductTile({ product, priority = false, sizes = V2_TILE_SIZES, facts }: { product: ProductSummary; priority?: boolean; sizes?: string; facts?: string | null }) {
  const t = useSapilCopy();
  const locale = useShopLocale();
  const price = useProductDisplayPrice(product);
  const model = toSapilCardModel(product, t, locale, price);
  const { add, added } = useSapilCardAdd(product, model);
  const soldOut = model.outOfStock || model.unavailable;
  return (
    <article className="v2-pc">
      <div className="pw">
      <SapilLink href={model.href} className="pi" aria-label={model.name} tabIndex={-1}>
        {model.image ? <MediaImage src={model.image} alt={model.name} fill sizes={sizes} priority={priority} /> : null}
        {soldOut ? (
          <span className="tag">{t("shopV2.soldOut")}</span>
        ) : model.discountPercent ? (
          <span className="tag ink">{t("shopV2.percentOff", { percent: model.discountPercent })}</span>
        ) : null}
      </SapilLink>
      {add ? (
        <button type="button" className="v2-btn qa" onClick={add} aria-label={t("shopV2.addNamed", { name: model.name })}>
          {added ? t("shopV2.added") : t("shopV2.addToBag")}
        </button>
      ) : null}
      </div>
      <div className="pm">
        <h3>
          <SapilLink href={model.href}>{model.name}</SapilLink>
        </h3>
        <V2Price product={product} />
      </div>
      {facts ? <div className="pf">{facts}</div> : null}
    </article>
  );
}
