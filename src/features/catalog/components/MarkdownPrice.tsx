"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { formatMoney } from "@/lib/format/money";
import type { Markdown } from "../utils/priceSummary";

/**
 * A product's markdown next to its price (UAE-G450): the was-price struck out and the whole
 * percentage off, both as the server sent them (`priceSummary.markdown`). Nothing is drawn when
 * the server sent no markdown; the website never compares prices or works out a percentage.
 */
export function MarkdownPrice({
  markdown,
  currency,
  className,
}: {
  markdown: Markdown | null | undefined;
  currency: string | null | undefined;
  className?: string;
}) {
  const t = useShopCopy();
  if (!markdown || !currency) return null;
  // On a narrow card the two parts wrap as whole units (UAE-G835): the struck price never breaks
  // between its currency and amount (an identifier-like token, kept left to right in <bdi>), and
  // the badge stays on one line.
  return (
    <span className={`inline-flex max-w-full flex-wrap items-baseline gap-x-[6px] gap-y-0.5 ${className ?? ""}`} data-markdown>
      <s className="relative font-medium whitespace-nowrap text-[rgb(33_33_33/0.45)]">
        <span className="sr-only">{t("catalog.markdown.wasPrice")} </span>
        <bdi dir="ltr">{formatMoney(markdown.compareAtPrice, currency)}</bdi>
      </s>
      {markdown.percentOff > 0 ? (
        <span className="font-semibold whitespace-nowrap text-[var(--copper,#8c4435)]">
          {t("promo.percentOff", { percent: markdown.percentOff })}
        </span>
      ) : null}
    </span>
  );
}

/**
 * Contract C5 (gap 37): the price after an automatic product discount with no condition, as the
 * server sent it (`promoPrice`), when it is below the price shown. Null otherwise.
 */
export function promoPriceBelow(price: number | null | undefined, promoPrice: number | null | undefined): number | null {
  if (price == null || promoPrice == null) return null;
  return Number.isFinite(promoPrice) && promoPrice > 0 && promoPrice < price ? promoPrice : null;
}

/**
 * The offer price, then the price before it struck out (the compare-at price when the product
 * is also marked down). No percentage: the server sends none for this price.
 */
export function PromoPrice({
  price,
  promoPrice,
  markdown,
  currency,
  className,
}: {
  price: number;
  promoPrice: number;
  markdown: Markdown | null | undefined;
  currency: string | null | undefined;
  className?: string;
}) {
  const t = useShopCopy();
  return (
    <>
      <span data-promo-price className="whitespace-nowrap">
        <bdi dir="ltr">{formatMoney(promoPrice, currency)}</bdi>
      </span>
      <s className={`relative font-medium whitespace-nowrap text-[rgb(33_33_33/0.45)] ${className ?? ""}`}>
        <span className="sr-only">{t("catalog.markdown.wasPrice")} </span>
        <bdi dir="ltr">{formatMoney(markdown?.compareAtPrice ?? price, currency)}</bdi>
      </s>
    </>
  );
}
