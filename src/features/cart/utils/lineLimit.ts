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
