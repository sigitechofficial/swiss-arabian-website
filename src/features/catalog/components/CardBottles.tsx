"use client";

import type { ReactNode } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { formatMoney } from "@/lib/format/money";
import { cardSize, cardSizePrice, cardSizes, cardSizesSlot } from "@/styles/productCard";
import { useCardBottles, type CardBottlesChoice } from "../hooks/useCardBottles";
import type { ProductSummary } from "../types/product";
import { PendingPrice } from "./MarkdownPrice";

type CardBottlesProps<T extends ProductSummary> = {
  product: T;
  /** False on a card that stands for one exact product (the wishlist, a set's piece). */
  enabled?: boolean;
  /**
   * Draws the card for the bottle chosen; `sizes` goes after the price (null: nothing to choose). Phones
   * have their own control instead, made from `bottles` (`CardFactsLine`).
   */
  children: (shown: T, sizes: ReactNode, bottles: CardBottlesChoice) => ReactNode;
};

const NO_CHOICE: CardBottlesChoice = { choices: [], choose: () => {} };

/**
 * A card whose scent comes in several bottles offers them on the card (owner, 2026-12-24): choosing
 * one changes the photo, price, link and what Add to bag adds. Each shows its own price. Only bottles linked in the admin
 * ("scent group") and sold in this market count; any other card is drawn as it is and asks nothing.
 */
export function CardBottles<T extends ProductSummary>({ product, enabled = true, children }: CardBottlesProps<T>) {
  if (!enabled || !product.scentGroupCode) return <>{children(product, null, NO_CHOICE)}</>;
  return <LinkedCard product={product}>{children}</LinkedCard>;
}

function LinkedCard<T extends ProductSummary>({ product, children }: Omit<CardBottlesProps<T>, "enabled">) {
  const t = useShopCopy();
  const { shown, choices, pending, choose } = useCardBottles(product);

  const sizes = choices.length ? (
    <div className={cardSizesSlot} data-card-sizes-row>
      <div className={cardSizes} role="group" aria-label={t("pdp.otherBottles.title")} data-card-sizes>
        {choices.map(({ product: bottle, label }) => (
          <button
            key={bottle.id}
            type="button"
            className={cardSize}
            aria-pressed={bottle.id === shown.id}
            onClick={() => choose(bottle.id)}
          >
            <bdi>{label}</bdi>
            <BottlePrice bottle={bottle} />
          </button>
        ))}
      </div>
    </div>
  ) : pending ? (
    // The row's place while the bottles load, so a touch screen's card does not grow under the shopper.
    <div className={cardSizesSlot} aria-hidden="true" data-card-sizes-row />
  ) : null;

  return <>{children(shown, sizes, { choices, choose })}</>;
}

/** What this shopper pays for the bottle (the one price rule); the card's price line has the was-price. */
function BottlePrice({ bottle }: { bottle: ProductSummary }) {
  const price = useProductDisplayPrice(bottle);
  if (!price) return null;
  if (price.pending) return <PendingPrice price={price} className={cardSizePrice} />;
  return (
    <bdi dir="ltr" className={cardSizePrice}>
      {formatMoney(price.now, price.currency)}
    </bdi>
  );
}
