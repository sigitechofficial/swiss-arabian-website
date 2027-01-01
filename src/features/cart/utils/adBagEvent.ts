import { adAddToCart } from "@/lib/analytics/adEvents";
import { googleAddToCart, googleRemoveFromCart } from "@/lib/analytics/googleEvents";
import type { CartLine } from "@/stores/useCartStore";
import type { ApiCart } from "../types/cart";

/** What was just put in the bag, by whichever id the caller added it with. */
export type BagAddition = {
  sku?: string | null;
  variantId?: string | null;
  cartItemId?: string | null;
  quantity: number;
};

/**
 * The ad pixels' and Google's "add to cart", from the server's answer to the add: its SKU, price and currency. An item
 * the bag does not hold afterwards is not reported. Never breaks the add.
 */
export function reportBagAddition(cart: ApiCart | null | undefined, added: BagAddition[]): void {
  try {
    const items = added.flatMap((addition) => {
      const item = cart?.items?.find(
        (line) =>
          (addition.cartItemId && line.cartItemId === addition.cartItemId) ||
          (addition.sku && line.sku === addition.sku) ||
          (addition.variantId && line.variantId === addition.variantId),
      );
      if (!item) return [];
      const unitPrice = Number(item.unitPriceEstimate ?? "");
      return [
        {
          sku: item.sku,
          name: item.productName,
          quantity: addition.quantity,
          unitPrice: unitPrice > 0 ? unitPrice : null,
        },
      ];
    });
    if (items.length === 0) return;
    adAddToCart(items, cart?.currency);
    googleAddToCart(items, cart?.currency);
  } catch {
    // measurement only
  }
}

/**
 * Google's "remove from cart", once the server took the units out. The line is the one the bag showed:
 * the server's answer no longer holds a removed line. A line without a SKU is not reported.
 */
export function reportBagRemoval(line: CartLine, quantity: number): void {
  try {
    const unitPrice = line.unitPrice > 0 ? line.unitPrice : null;
    googleRemoveFromCart([{ sku: line.sku, name: line.title, quantity, unitPrice }], line.currency);
  } catch {
    // measurement only
  }
}
