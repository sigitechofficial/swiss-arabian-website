import type {
  InsiderCartItemPayload,
  InsiderCartSnapshot,
} from "@/lib/insider";
import type { CartLine } from "@/stores/useCartStore";

export function productPageUrl(slug: string): string | undefined {
  if (typeof window === "undefined" || !slug) return undefined;
  return `${window.location.origin}/products/${slug}`;
}

export function cartLineToInsiderItem(
  line: CartLine,
  quantity = line.quantity,
): InsiderCartItemPayload {
  return {
    id: line.variantId,
    sku: line.variantId,
    name: line.title,
    price: line.unitPrice,
    currency: line.currency,
    quantity,
    imageUrl: line.imageUrl ?? null,
    productUrl: productPageUrl(line.slug),
    category: null,
    brand: null,
    ...(line.sizeLabel ? { size: line.sizeLabel } : {}),
    ...(line.productId || line.variantId
      ? { groupcode: line.productId || line.variantId }
      : {}),
    stock: line.isSellable === false ? 0 : 1,
    color: "",
  };
}

/**
 * The delivery fee the server quoted for the bag, or 0 while none is quoted. Delivery fees are set
 * per market and method in the admin, so no fee is ever assumed here.
 */
export function quotedCartShipping(quotedShipping?: number | null): number {
  const quoted = Number(quotedShipping ?? 0);
  return Number.isFinite(quoted) && quoted > 0 ? quoted : 0;
}

/** Grand total. Adds flat shipping when the quoted total did not include a fee. */
export function quotedCartTotal(input: {
  merchandise: number;
  quotedTotal?: number | null;
  quotedShipping?: number | null;
  shipping: number;
}): number {
  const quotedTotal = Number(input.quotedTotal);
  if (input.quotedTotal != null && Number.isFinite(quotedTotal)) {
    const already = Number(input.quotedShipping ?? 0);
    const included = Number.isFinite(already) ? already : 0;
    return quotedTotal + Math.max(0, input.shipping - included);
  }
  return input.merchandise + input.shipping;
}

export function cartSnapshotFromLines(
  lines: CartLine[],
  total: number,
  shippingCost = 0,
): InsiderCartSnapshot {
  return {
    total,
    shippingCost,
    items: lines.map((line) => cartLineToInsiderItem(line)),
  };
}
