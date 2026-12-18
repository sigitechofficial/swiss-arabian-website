"use client";

import { PendingPrice } from "@/features/catalog/components/MarkdownPrice";
import { useMemo, useState } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { useMarketMerchSettings } from "@/features/markets/hooks/useMarketMerchSettings";
import { firstCurrencyCode } from "@/lib/format/money";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import type { ProductSummary } from "@/features/catalog/types/product";
import { stripHtml } from "@/features/catalog/utils/catalogHtml";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Button, Dialog, Eyebrow, Price, buttonClass } from "../../ui";
import { cx, tintStyle } from "../../ui/shared";
import type { SapilCardModel } from "./productCardModel";
import { SapilLocaleLink } from "./SapilLocaleLink";
import { SapilStockAlert } from "../product-page/SapilStockAlert";
import { deliveryPerks } from "../product-page/deliveryPerks";
import { DeliveryPerksList } from "../product-page/DeliveryPerksList";
import { formatSapilPrice } from "../shared/money";

/**
 * v9 quick view (`dialog` + `.qv`): the product's images on its tile, kind and
 * name, short description, price and Add to bag, a link to the full page, and
 * the market's delivery notes at the foot of the column (as on the product page).
 * Built from the listing summary and the market's settings (no extra request).
 */
export function SapilQuickView({
  product,
  model,
  open,
  onClose,
  onAdd,
}: {
  product: ProductSummary;
  model: SapilCardModel;
  open: boolean;
  onClose: () => void;
  /** Adds one to the bag (the bag opens); absent when the product can't be bought. */
  onAdd?: () => void;
}) {
  const t = useSapilCopy();
  const images = (product.imageUrls?.length ? product.imageUrls : model.image ? [model.image] : []).slice(0, 4);
  const [index, setIndex] = useState(0);
  const main = images[index] ?? images[0];
  const tagline = stripHtml(product.subtitle).trim();
  const locale = useShopLocale();
  const marketCurrency = useMarketCurrency();
  const currency = firstCurrencyCode(product.currency, marketCurrency);
  const money = useMemo(() => (n: number) => formatSapilPrice(n, currency, locale), [currency, locale]);
  const { delivery } = useMarketMerchSettings();
  const perks = deliveryPerks(null, delivery);
  return (
    <Dialog open={open} onClose={onClose} label={t("product.quickViewOf", { name: model.name })} closeLabel={t("product.close")}>
      <div className="grid grid-cols-2 max-900:grid-cols-1">
        <div
          style={tintStyle("--sapil-tile", model.tile)}
          className="bg-sapil-tile flex flex-col items-center justify-center p-[32px] gap-[16px] min-h-[520px] max-900:min-h-0 max-900:p-[24px]"
        >
          {main ? (
            <div className="relative h-[400px] w-full max-900:h-[280px] [filter:drop-shadow(0_18px_18px_rgba(0,0,0,.14))]">
              <MediaImage src={main} alt={t("product.imageAlt", { name: model.name })} fill sizes="(max-width: 900px) 90vw, 480px" className="object-contain" />
            </div>
          ) : null}
          {images.length > 1 ? (
            <div className="flex gap-[8px]" role="group" aria-label={t("product.gallery")}>
              {images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  aria-pressed={i === index}
                  aria-label={t("product.imageN", { n: i + 1 })}
                  onClick={() => setIndex(i)}
                  className={cx(
                    "relative w-[56px] h-[56px] rounded-sapil-sm bg-sapil-card overflow-hidden border-2",
                    i === index ? "border-sapil-ink" : "border-transparent",
                  )}
                >
                  <MediaImage src={src} alt="" fill sizes="56px" className="object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex flex-col py-[44px] px-[40px] overflow-y-auto max-900:py-[28px] max-900:px-[24px]">
          {model.tags.length ? <Eyebrow>{model.tags.join(" · ")}</Eyebrow> : null}
          <h2 className="text-[40px] mt-[10px] mb-[6px] max-900:text-[32px]">{model.name}</h2>
          {tagline ? (
            <p className="font-sapil-serif italic text-[19px] text-sapil-ink-2 mb-[18px]">{tagline}</p>
          ) : null}
          <div className="flex items-center gap-[16px] flex-wrap mt-[18px]">
            <Price value={(model.pricePending ? <PendingPrice text={model.price} /> : model.price)} was={model.was} wasLabel={t("product.was")} className="text-[24px]" />
            {onAdd ? (
              <Button
                variant="bag"
                onClick={() => {
                  onAdd();
                  onClose();
                }}
              >
                {t("product.addToBag")}
              </Button>
            ) : (
              <>
                <span className="text-[14px] font-[600] text-sapil-sale">
                  {model.unavailable ? t("product.unavailable") : t("product.outOfStock")}
                </span>
                {model.unavailable ? null : <SapilStockAlert product={product} className={buttonClass("dark")} />}
              </>
            )}
          </div>
          <p className="mt-[24px]">
            <Button variant="link" href={model.href} LinkComponent={SapilLocaleLink} onClick={onClose}>
              {t("product.viewFullDetails")}
            </Button>
          </p>
          {/* Pinned to the foot of the column, so the tall image side has a matching base. */}
          {perks.length ? (
            <div className="mt-auto pt-[28px]">
              <DeliveryPerksList perks={perks} money={money} stacked className="m-0" />
            </div>
          ) : null}
        </div>
      </div>
    </Dialog>
  );
}
