"use client";

import { useEffect, useRef } from "react";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useAddToCart } from "@/features/cart";
import { setQuantityOptimistic } from "@/features/cart/api/optimisticCart";
import { useBagLineRoom } from "@/features/cart/hooks/useBagLineRoom";
import { isRemoteLine, useTakeOneFromBag } from "@/features/cart/hooks/useRemoveBagLine";
import { cartLineForProduct, lineFullNote } from "@/features/cart/utils/lineLimit";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { titleWords } from "@/lib/i18n/wordCase";
import { useCartStore } from "@/stores/useCartStore";
import {
  cardAddButton,
  cardAddLabelLong,
  cardAddLabelShort,
  cardQty,
  cardQtyButton,
  cardQtyNote,
  cardQtyValue,
} from "@/styles/productCard";
import { visuallyHidden } from "@/styles/siteChrome";

const MINUS = "M4 10h12";
const PLUS = "M10 4v12M4 10h12";

function Sign({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/**
 * The card's Add to bag. Once the bag holds the product, the same place shows how many, with - and +
 * (owner, 2026-12-24): they change the bag's own line, so every card of the product and the bag agree,
 * and taking out the last one brings Add to bag back. At the line's limit the card says why
 * ("Max 9 in bag"; owner, 2026-12-21) in the place of +, so the words fit a phone card.
 */
export function AddToBagButton({
  product,
  variant: _variant = "product",
}: {
  product: ProductSummary;
  variant?: "product" | "trend";
}) {
  const copy = useShopCopy();
  const { addToCart } = useAddToCart();
  const line = useCartStore((state) => cartLineForProduct(state.lines, product));
  const updateLocalQuantity = useCartStore((state) => state.updateQuantity);
  const takeOne = useTakeOneFromBag();
  const room = useBagLineRoom(product);
  const fullNote = lineFullNote(room, copy);
  const name = titleWords(product.title);

  // The pressed button goes away when the first one is added, the last one taken out or the limit
  // reached: keep the keyboard's place on the button that replaced it.
  const root = useRef<HTMLElement | null>(null);
  const keepFocus = useRef(false);
  const inBag = Boolean(line);
  useEffect(() => {
    if (!keepFocus.current) return;
    keepFocus.current = false;
    const buttons = root.current?.querySelectorAll<HTMLElement>("button");
    const target = inBag ? buttons?.[buttons.length - 1] : root.current;
    target?.focus({ preventScroll: true });
  }, [inBag, room.full]);

  if (line) {
    return (
      <div
        ref={(node) => {
          root.current = node;
        }}
        className={cardQty}
        data-card-qty
      >
        <button
          type="button"
          className={cardQtyButton}
          aria-label={copy(line.quantity > 1 ? "cart.line.decreaseNamed" : "cart.line.removeNamed", { name })}
          onClick={() => {
            keepFocus.current = line.quantity <= 1;
            takeOne(line);
          }}
        >
          <Sign d={MINUS} />
        </button>
        <span className={fullNote ? cardQtyNote : cardQtyValue} aria-live="polite">
          <span aria-hidden={fullNote ? undefined : true}>{fullNote ?? line.quantity}</span>
          {fullNote ? null : (
            <span className={visuallyHidden}>{copy("pdp.inBagCount", { count: line.quantity })}</span>
          )}
        </span>
        {room.full ? null : (
          <button
            type="button"
            className={cardQtyButton}
            aria-label={copy("cart.line.increaseNamed", { name })}
            onClick={() => {
              keepFocus.current = room.limit != null && line.quantity + 1 >= room.limit;
              if (isRemoteLine(line)) setQuantityOptimistic(line.variantId, line.quantity + 1);
              else updateLocalQuantity(line.variantId, line.quantity + 1);
            }}
          >
            <Sign d={PLUS} />
          </button>
        )}
      </div>
    );
  }

  return (
    <button
      ref={(node) => {
        root.current = node;
      }}
      className={cardAddButton}
      type="button"
      aria-label={`${copy("addToBag")}: ${name}`}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        keepFocus.current = true;
        // Instant: the bag updates now; the API syncs behind.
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
      <Sign d={PLUS} />
      {/* Phones: "Add", so the button covers less of the photo (the name says the rest). */}
      <span className={cardAddLabelLong}>{copy("addToBag")}</span>
      <span className={cardAddLabelShort} aria-hidden="true">
        {copy("addToBagShort")}
      </span>
    </button>
  );
}
