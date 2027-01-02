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
 * and taking out the last one brings Add to bag back. At the line's limit + is simply off (owner,
 * 2026-12-26; it said "Max 9 in bag"): why is in its tooltip and read out. It is off with
 * `aria-disabled`, so the keyboard keeps its place on it.
 */
/** The looks a brand page design may give the button (Sapil v2's tiles); the site's card styles otherwise. */
export type AddToBagButtonClasses = {
  add: string;
  labelLong: string;
  labelShort: string;
  qty: string;
  qtyButton: string;
  qtyValue: string;
};

const CARD_CLASSES: AddToBagButtonClasses = {
  add: cardAddButton,
  labelLong: cardAddLabelLong,
  labelShort: cardAddLabelShort,
  qty: cardQty,
  qtyButton: cardQtyButton,
  qtyValue: cardQtyValue,
};

export function AddToBagButton({
  product,
  classes = CARD_CLASSES,
}: {
  product: ProductSummary;
  classes?: AddToBagButtonClasses;
}) {
  const copy = useShopCopy();
  const { addToCart } = useAddToCart();
  const line = useCartStore((state) => cartLineForProduct(state.lines, product));
  const updateLocalQuantity = useCartStore((state) => state.updateQuantity);
  const takeOne = useTakeOneFromBag();
  const room = useBagLineRoom(product);
  const fullNote = lineFullNote(room, copy);
  const name = titleWords(product.title);

  // The pressed button goes away when the first one is added or the last one taken out: keep the
  // keyboard's place on the button that replaced it.
  const root = useRef<HTMLElement | null>(null);
  const keepFocus = useRef(false);
  const inBag = Boolean(line);
  useEffect(() => {
    if (!keepFocus.current) return;
    keepFocus.current = false;
    const buttons = root.current?.querySelectorAll<HTMLElement>("button");
    const target = inBag ? buttons?.[buttons.length - 1] : root.current;
    target?.focus({ preventScroll: true });
  }, [inBag]);

  if (line) {
    return (
      <div
        ref={(node) => {
          root.current = node;
        }}
        className={classes.qty}
        data-card-qty
      >
        <button
          type="button"
          className={classes.qtyButton}
          aria-label={copy(line.quantity > 1 ? "cart.line.decreaseNamed" : "cart.line.removeNamed", { name })}
          onClick={() => {
            keepFocus.current = line.quantity <= 1;
            takeOne(line);
          }}
        >
          <Sign d={MINUS} />
        </button>
        <span className={classes.qtyValue} aria-live="polite">
          <span aria-hidden="true">{line.quantity}</span>
          <span className={visuallyHidden}>{fullNote ?? copy("pdp.inBagCount", { count: line.quantity })}</span>
        </span>
        <button
          type="button"
          className={classes.qtyButton}
          aria-label={copy("cart.line.increaseNamed", { name })}
          aria-disabled={room.full || undefined}
          title={fullNote ?? undefined}
          onClick={() => {
            if (room.full) return;
            if (isRemoteLine(line)) setQuantityOptimistic(line.variantId, line.quantity + 1);
            else updateLocalQuantity(line.variantId, line.quantity + 1);
          }}
        >
          <Sign d={PLUS} />
        </button>
      </div>
    );
  }

  return (
    <button
      ref={(node) => {
        root.current = node;
      }}
      className={classes.add}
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
      <span className={classes.labelLong}>{copy("addToBag")}</span>
      <span className={classes.labelShort} aria-hidden="true">
        {copy("addToBagShort")}
      </span>
    </button>
  );
}
