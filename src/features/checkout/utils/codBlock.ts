import type { Translator } from "@/lib/i18n/messages";
import type { CheckoutCodBlock } from "../types/checkout";

/** What the block depends on; a change means the payment list is read again. */
export const codBlockKey = (block: CheckoutCodBlock | null | undefined): string =>
  (block?.products ?? []).map((product) => product.productId).join(",");

/**
 * Why cash on delivery is not on offer: up to two products named, then how many more. A product
 * without a name still counts, so a shopper never removes the named ones and finds it still blocked.
 */
export function codBlockText(block: CheckoutCodBlock | null | undefined, t: Translator): string | null {
  const total = block?.products?.length ?? 0;
  if (!block || !total) return null;
  const [first, second] = block.products.flatMap(({ name }) => name?.trim() || []);
  if (first && total === 1) return t("checkout.codBlock.one", { first });
  if (!first || !second) return t("checkout.codBlock.some");
  return total > 2
    ? t("checkout.codBlock.more", { first, second, count: total - 2 })
    : t("checkout.codBlock.two", { first, second });
}
