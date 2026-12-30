import type { DisplayPriceInput } from "@/features/catalog/utils/displayPrice";

/**
 * A recommended product as the shared price takes it (`ShopperPrice`, Sapil's `SapilShopperPrice`):
 * its `amount` (the API's decimal string, the list price) in the market's currency, and its id, so the
 * price shown is this shopper's, with an automatic discount, as on the product's own page and in the
 * bag. The API's `price` text is written in the page language's order ("160.00 AED" in Arabic) and is
 * never parsed (QA-111). No amount or no currency: null, and no price.
 */
export function pricedItem(
  item: { productId?: string | null; amount?: string | null },
  currency: string | null | undefined,
): (DisplayPriceInput & { id: string | null }) | null {
  const amount = Number(item.amount ?? "");
  if (!item.amount || !Number.isFinite(amount) || !currency) return null;
  return { id: item.productId ?? null, price: amount, currency };
}
