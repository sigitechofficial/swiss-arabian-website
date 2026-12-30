"use client";

import { PendingPrice } from "@/features/catalog/components/MarkdownPrice";
import type { DisplayPriceInput } from "@/features/catalog/utils/displayPrice";
import { useProductDisplayPrice, useProductDisplayPrices } from "@/features/promotions/hooks/useProductDisplayPrice";
import { SapilShopperPrice } from "../../components/shared/SapilShopperPrice";
import { useSapilPrice } from "../../components/shared/useSapilPrice";

type Priced = (DisplayPriceInput & { id?: string | null }) | null | undefined;

/** A v2 price: what this shopper pays (D56, Sapil's shopper price), styled by the design's `.price`. */
export function V2Price({ product, className = "price" }: { product: Priced; className?: string }) {
  if (!product) return null;
  return <SapilShopperPrice product={product} className={className} wasClassName="" />;
}

/**
 * A set's deal line: its words around this shopper's price, then the was-price and the saving. While this
 * shopper's discount is still being asked, the price slot waits (the list price may not be what the bag charges).
 */
export function V2Deal({
  product,
  line,
  save,
}: {
  product: Priced;
  line: (price: string) => string;
  save: (percent: number) => string;
}) {
  const money = useSapilPrice();
  const price = useProductDisplayPrice(product);
  if (!price) return null;
  if (price.pending) {
    return (
      <div className="deal price">
        <PendingPrice price={price} text={line(money(price.now, price.currency))} />
      </div>
    );
  }
  return (
    <div className="deal price">
      {line(money(price.now, price.currency))}
      {price.was != null ? <s>{money(price.was, price.currency)}</s> : null}
      {price.percentOff ? <em>{save(price.percentOff)}</em> : null}
    </div>
  );
}

/**
 * The lowest price this shopper pays among some products ("from …"), formatted; null when none has a price
 * or while a discount answer is pending (the line then waits rather than show a price the bag may not charge).
 */
export function useV2FromPrice(products: Priced[]): string | null {
  const money = useSapilPrice();
  const prices = useProductDisplayPrices(products);
  if (prices.some((p) => p?.pending)) return null;
  const priced = prices.filter((p): p is NonNullable<typeof p> => p != null);
  if (!priced.length) return null;
  const low = priced.reduce((a, b) => (b.now < a.now ? b : a));
  return money(low.now, low.currency);
}

/**
 * This shopper's price for each product, formatted, in the same order: "" when it has none, and "" while its
 * discount answer is pending (the 3D scene writes the text when it arrives).
 */
export function useV2PriceTexts(products: Priced[]): string[] {
  const money = useSapilPrice();
  return useProductDisplayPrices(products).map((price) => (price && !price.pending ? money(price.now, price.currency) : ""));
}
