import { adAddToCart } from "@/lib/analytics/adEvents";
import { googleAddToCart } from "@/lib/analytics/googleEvents";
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
