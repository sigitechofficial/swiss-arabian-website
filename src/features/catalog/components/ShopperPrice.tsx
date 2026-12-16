"use client";

import type { ReactNode } from "react";
import type { DisplayPriceInput } from "../utils/displayPrice";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { DisplayPriceText } from "./MarkdownPrice";

/**
 * A product's price as the shopper will pay it, in Swiss Arabian's style: list price, markdown and
 * this shopper's automatic discount joined by the one rule (`useProductDisplayPrice`). The screen
 * passes the product and nothing else, so no screen can show a price the bag will not charge.
 */
export function ShopperPrice({
  product,
  unavailable = null,
  className,
  nowClassName,
  showPercent,
}: {
  product: DisplayPriceInput & { id?: string | null };
  /** Shown when the product has no price in a known currency. */
  unavailable?: ReactNode;
  className?: string;
  nowClassName?: string;
  /** False where the card shows the percentage on its photo (`CardCorner`). */
  showPercent?: boolean;
}) {
  const price = useProductDisplayPrice(product);
  if (!price) return <>{unavailable}</>;
  return <DisplayPriceText price={price} className={className} nowClassName={nowClassName} showPercent={showPercent} />;
}
