"use client";

import type { DisplayPriceInput } from "@/features/catalog/utils/displayPrice";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { PendingPrice } from "@/features/catalog/components/MarkdownPrice";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { useSapilPrice } from "./useSapilPrice";

/**
 * A product's price as this shopper pays it, in Sapil's money format: list, markdown and automatic
 * discount joined by the one rule (`useProductDisplayPrice`, D56), with what it was struck. Sapil
 * screens that show a product's price outside a card render it through this.
 */
export function SapilShopperPrice({
  product,
  prefix = "",
  className,
  wasClassName = "text-sapil-muted font-[400] text-[.875em] ms-[6px]",
}: {
  product: DisplayPriceInput & { id?: string | null };
  /** Text before the price (e.g. " · " after a name); nothing is shown without a price. */
  prefix?: string;
  className?: string;
  wasClassName?: string;
}) {
  const t = useSapilCopy();
  const money = useSapilPrice();
  const price = useProductDisplayPrice(product);
  if (!price) return null;
  if (price.pending) {
    return (
      <span className={className}>
        {prefix}
        <PendingPrice price={price} text={money(price.now, price.currency)} />
      </span>
    );
  }
  return (
    <span className={className} data-display-price={price.source}>
      {prefix}
      {money(price.now, price.currency)}
      {price.was != null ? (
        <s className={wasClassName}>
          <span className="sr-only">{t("product.was")} </span>
          {money(price.was, price.currency)}
        </s>
      ) : null}
    </span>
  );
}
