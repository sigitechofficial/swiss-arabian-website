"use client";

import type { ReactNode } from "react";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { WishlistHeartButton } from "@/features/wishlist/components/WishlistHeartButton";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { cardCorner, cardCornerUnderTag, cardSaleTag, railCorner } from "@/styles/productCard";
import type { DisplayPriceInput } from "../utils/displayPrice";

/**
 * A product card's top-end corner, the same on every card: the wishlist heart, then "30% off" under
 * it when this shopper's price is a markdown or an automatic discount (the server's percentage; owner,
 * 2026-12-17: an offer's "50% off" stood under the price, a markdown's in the corner). One column, so the badge
 * takes the corner itself on a product that has no heart.
 */
export function CardCorner({
  product,
  heart,
  tagged = false,
  rail = false,
}: {
  product: DisplayPriceInput & { id: string; title: string };
  /** Replaces the card's own heart (the wishlist page's); false for a card without one (the chat's). */
  heart?: ReactNode;
  /** The card also has a label in the top-start corner ("Best Seller"). */
  tagged?: boolean;
  /** A home rail's card, narrower on phones. */
  rail?: boolean;
}) {
  const t = useShopCopy();
  const price = useProductDisplayPrice(product);
  const percentOff = price?.percentOff ?? price?.promoPercent ?? 0;
  return (
    <div className={[cardCorner, tagged && cardCornerUnderTag, rail && railCorner].filter(Boolean).join(" ")}>
      {heart ?? <WishlistHeartButton productId={product.id} productName={product.title} />}
      {percentOff > 0 ? (
        <span className={cardSaleTag} data-sale-tag>
          <span className="max-[1023px]:sr-only">{t("promo.percentOff", { percent: percentOff })}</span>
          {/* Phones and tablets: the number alone, as wide as the heart above it, so it stays clear of the bottle. */}
          <bdi className="hidden max-[1023px]:inline" dir="ltr" aria-hidden="true">
            {`-${percentOff}%`}
          </bdi>
        </span>
      ) : null}
    </div>
  );
}
