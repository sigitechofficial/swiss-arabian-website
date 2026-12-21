import { insufficientStockMessage } from "@/lib/api/userFacingErrors";
import type { Translator } from "@/lib/i18n/messages";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import type { CartLine } from "@/stores/useCartStore";

/**
 * A bag line's limit comes from the cart answer (UAE-G461): `maxQuantity` is the lower of the
 * stock and the market's per-line limit, and `limitedBy` says which, so the words fit.
 */
type LineLimit = Pick<CartLine, "maxQuantity" | "limitedBy">;

/** The line holds as many as it can, so + has nothing left to add. */
export function atLineLimit(line: Pick<CartLine, "quantity" | "maxQuantity">): boolean {
  return line.maxQuantity != null && line.quantity >= line.maxQuantity;
}

/** What Add to bag says when the line is already full; same words as the server's refusal. */
export function fullLineMessage(
  limit: { maxQuantity: number; limitedBy?: LineLimit["limitedBy"] },
  t: Translator = pageTranslator(),
): string {
  return limit.limitedBy === "LINE_LIMIT"
    ? t("error.lineLimit", { count: limit.maxQuantity })
    : insufficientStockMessage({ availableQty: limit.maxQuantity, inBagQty: limit.maxQuantity }, t);
}

/** Shown under a line that is full: "Limit 9 per order" or "Only 4 available". Null below its limit. */
export function lineLimitNote(
  line: Pick<CartLine, "quantity"> & LineLimit,
  t: Translator = pageTranslator(),
): string | null {
  if (!atLineLimit(line) || line.maxQuantity == null) return null;
  return line.limitedBy === "LINE_LIMIT"
    ? t("cart.lineLimitNote", { count: line.maxQuantity })
    : t("cart.stockLimitNote", { count: line.maxQuantity });
}

/**
 * How much room a product's bag line has, before anything is sent (owner, 2026-12-21: a shopper
 * kept tapping Add past the limit and only the server's refusal stopped them). The limit is the
 * line's own once the bag has answered (stock or the market's limit, `limitedBy` says which), else
 * the market's per-line limit (Markets → max quantity per line). Null limit: none, the server
 * still refuses more than is in stock.
 */
export function lineRoom(
  line: (Pick<CartLine, "quantity"> & Partial<LineLimit>) | undefined,
  marketMaxPerLine: number | null | undefined,
): { limit: number | null; limitedBy: CartLine["limitedBy"]; inBag: number; full: boolean } {
  const inBag = line?.quantity ?? 0;
  const limit = line?.maxQuantity ?? marketMaxPerLine ?? null;
  const limitedBy = line?.maxQuantity != null ? line.limitedBy : "LINE_LIMIT";
  return { limit, limitedBy, inBag, full: limit != null && inBag >= limit };
}

/**
 * The words on a full line's Add button ("Max 9 in bag", owner 2026-12-21, on every screen size;
 * "Only 4 available" when stock is the limit), or null when it has room.
 */
export function lineFullNote(
  room: { limit: number | null; limitedBy: CartLine["limitedBy"]; full: boolean },
  t: Translator = pageTranslator(),
): string | null {
  if (!room.full || room.limit == null) return null;
  return room.limitedBy === "LINE_LIMIT"
    ? t("cart.lineLimitInBag", { count: room.limit })
    : t("cart.stockLimitNote", { count: room.limit });
}

/** The bag line of a product: by variant, SKU or slug. */
export function cartLineForProduct(
  lines: CartLine[],
  product: { variantId?: string | null; sku?: string | null; slug?: string | null },
): CartLine | undefined {
  const keys = [product.variantId, product.sku, product.slug].filter((key): key is string =>
    Boolean(key?.trim()),
  );
  return lines.find((line) => keys.includes(line.variantId) || (Boolean(product.slug) && line.slug === product.slug));
}

