"use client";

import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import { pricedItem } from "../utils/itemPrice";

/** A recommended product's price for this shopper, in Swiss Arabian's style; nothing without one. */
export function RecommendedPrice({
  item,
  currency,
  as: Tag = "span",
  className,
}: {
  item: { productId?: string | null; amount?: string | null };
  currency: string | null | undefined;
  as?: "p" | "span";
  className?: string;
}) {
  const product = pricedItem(item, currency);
  return product ? (
    <Tag className={className}>
      <ShopperPrice product={product} />
    </Tag>
  ) : null;
}
