"use client";

import { useState } from "react";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useAddToCart } from "@/features/cart";
import { lineFullNote, lineRoom } from "@/features/cart/utils/lineLimit";
import { cartLineForProduct } from "@/features/catalog/hooks/useProductDetailPage";
import { useMarketMerchSettings } from "@/features/markets/hooks/useMarketMerchSettings";
import { useCartStore } from "@/stores/useCartStore";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  cardAddButton,
  cardAddButtonFull,
  cardAddCheck,
  cardAddLabelLong,
  cardAddLabelShort,
  cardAddPlus,
} from "@/styles/productCard";

export function AddToBagButton({
  product,
  variant: _variant = "product",
}: {
  product: ProductSummary;
  variant?: "product" | "trend";
}) {
  const copy = useShopCopy();
  const { addToCart } = useAddToCart();
  const [pressed, setPressed] = useState(false);
  const { maxQuantityPerLine } = useMarketMerchSettings();
  const cartLine = useCartStore((state) => cartLineForProduct(state.lines, product));
  // The bag line already holds its limit (the market's per-order limit, or every unit in stock):
  // the button is off and says why, so a shopper is stopped before the bag refuses (owner, 2026-12-21).
  const room = lineRoom(cartLine, maxQuantityPerLine);
  const fullNote = lineFullNote(room, copy);

  return (
    <button
      className={room.full ? `${cardAddButton} ${cardAddButtonFull}` : cardAddButton}
      type="button"
      aria-pressed={pressed}
      aria-label={fullNote ? `${fullNote}: ${product.title}` : `${copy("addToBag")}: ${product.title}`}
      disabled={room.full}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (room.full) return;
        // Instant: the bag updates and opens now; the API syncs behind.
        setPressed(true);
        void addToCart({
          sku: product.sku,
          variantId: product.variantId,
          slug: product.slug,
          title: product.title,
          imageUrl: product.imageUrl,
          price: product.price,
          currency: product.currency,
          quantity: 1,
        });
      }}
    >
      {fullNote ? null : (
        <>
      <svg
        className={cardAddPlus}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <path d="M10 4v12M4 10h12" />
      </svg>
      <svg
        className={cardAddCheck}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path d="M4 10.5l4 4 8-9.5" />
      </svg>
        </>
      )}
      {fullNote ? (
        <>
          <span className={cardAddLabelLong}>{fullNote}</span>
          {/* Phones: "Max 9", so it fits the short button like "Add". */}
          <span className={cardAddLabelShort} aria-hidden="true">
            {copy("cart.lineLimitShort", { count: room.limit ?? 0 })}
          </span>
        </>
      ) : (
        <>
          {/* Phones: "Add", so the button covers less of the photo (the name says the rest). */}
          <span className={cardAddLabelLong}>{copy("addToBag")}</span>
          <span className={cardAddLabelShort} aria-hidden="true">
            {copy("addToBagShort")}
          </span>
        </>
      )}
    </button>
  );
}
