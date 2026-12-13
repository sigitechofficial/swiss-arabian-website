"use client";

import { useMemo, useState } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Button, PRODUCT_CARD_ZOOM, Price } from "../../ui";
import { cx, tintValue, type SapilTint } from "../../ui/shared";
import { promoPriceBelow } from "@/features/catalog/components/MarkdownPrice";
import { toSapilCardModel } from "./productCardModel";
import { useSapilCardAdd } from "./SapilProductCard";
import { SapilLocaleLink } from "./SapilLocaleLink";

/**
 * Compact product row for short lists on phones (e.g. the mood result): small tile,
 * name and price, and a filled "Add" button that adds one to the bag.
 */
export function SapilProductRow({
  product,
  tile,
  className,
  promoPrice,
}: {
  product: ProductSummary;
  tile?: SapilTint;
  className?: string;
  /** D56: as `SapilProductCard`'s: the automatic product discount's price from the list's discovery. */
  promoPrice?: number | null;
}) {
  const t = useSapilCopy();
  const locale = useShopLocale();
  const offerPrice = promoPriceBelow(product.price, promoPrice);
  const model = useMemo(() => toSapilCardModel(product, t, locale, offerPrice), [product, t, locale, offerPrice]);
  const { add, added } = useSapilCardAdd(product, model);
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <div className={cx("flex items-center gap-[14px] text-start", className)}>
      <SapilLocaleLink
        href={model.href}
        aria-label={t("product.viewProduct", { name: model.name })}
        className="relative shrink-0 w-[72px] aspect-[1/1.25] rounded-[12px] overflow-hidden"
        style={{ background: tintValue(tile ?? model.tile) }}
      >
        {model.image && !imageFailed ? (
          <MediaImage
            src={model.image}
            alt={t("product.imageAlt", { name: model.name })}
            fill
            sizes="72px"
            loading="lazy"
            onError={() => setImageFailed(true)}
            className={PRODUCT_CARD_ZOOM[model.shape]}
          />
        ) : null}
      </SapilLocaleLink>
      <div className="min-w-0 flex-1">
        <SapilLocaleLink href={model.href} className="block font-sapil-sans text-[15px] leading-[1.25] text-sapil-ink truncate">
          {model.name}
        </SapilLocaleLink>
        <div className="mt-[4px]">
          <Price variant="card" value={model.price} was={model.was} wasLabel={t("product.was")} />
        </div>
      </div>
      {add ? (
        <Button variant="add" done={added} onClick={add} aria-label={t("product.addToBagNamed", { name: model.name })} className="shrink-0 min-w-[72px]">
          {added ? t("product.added") : t("product.add")}
        </Button>
      ) : (
        <span className="shrink-0 text-[13px] text-sapil-muted">{model.outOfStock ? t("product.outOfStock") : t("product.unavailable")}</span>
      )}
    </div>
  );
}
