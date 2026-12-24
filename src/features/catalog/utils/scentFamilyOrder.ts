import type { CatalogProduct } from "../constants/catalogProducts";

/** New launches lead the row, but never fill it: a phone shows three tiles before a swipe. */
export const NEW_LAUNCHES_FIRST = 2;

/**
 * Minis, gift sets and hair mists: another way to buy a scent, not another scent. The API sends no
 * product type, so this reads the handle and the catalog tags, which are the same in every
 * language (the name is translated). It only decides a tile's place: a product it misses stays in
 * its best-seller place, and nothing is hidden or labelled by it.
 */
const OTHER_WAYS_TO_BUY = /(^|[^a-z])(minis?|miniatures?|gifts?|gift ?sets?|gifting|hair ?mists?|dual pack)([^a-z]|$)/;

export function isAnotherWayToBuy(product: Pick<CatalogProduct, "slug" | "tags">): boolean {
  return [product.slug, ...(product.tags ?? [])].some((words) =>
    OTHER_WAYS_TO_BUY.test(words.toLowerCase().replace(/[-_]+/g, " ")),
  );
}

/**
 * The order of "More scents from this family" (owner, 2026-12-25): up to two new launches (the
 * "New" badge, from the market's badge rules in the admin), then the other scents, then minis,
 * gift sets and hair mists. Inside each group the given order stays: the backend's best sellers
 * first, equal sales in the collection's own order.
 */
export function orderScentFamily<T extends Pick<CatalogProduct, "slug" | "tags" | "merchBadge">>(
  bestSellersFirst: readonly T[],
): T[] {
  const launches = bestSellersFirst.filter((product) => product.merchBadge === "new").slice(0, NEW_LAUNCHES_FIRST);
  const rest = bestSellersFirst.filter((product) => !launches.includes(product));
  return [
    ...launches,
    ...rest.filter((product) => !isAnotherWayToBuy(product)),
    ...rest.filter((product) => isAnotherWayToBuy(product)),
  ];
}
