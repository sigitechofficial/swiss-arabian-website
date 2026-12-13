export const promotionKeys = {
  all: ["promotions"] as const,
  applicable: (
    cartId: string,
    computedAt?: string | null,
    zoneCode?: string | null,
    customerId?: string | null,
  ) =>
    [
      ...promotionKeys.all,
      "applicable",
      cartId,
      zoneCode ?? "",
      customerId ?? "guest",
      computedAt ?? "",
    ] as const,
  /** Per page language too: the server writes the offers' names and lines in it (QA-97). */
  discovery: (zoneCode: string | null, customerId: string | null, productKey: string, locale: string) =>
    [...promotionKeys.all, "discovery", zoneCode ?? "", customerId ?? "guest", productKey, locale] as const,
  /** One product's automatic-discount price for this shopper (contract C5), filled in batches. */
  promoPrice: (zoneCode: string | null, customerId: string | null, locale: string, productId: string) =>
    [...promotionKeys.all, "promo-price", zoneCode ?? "", customerId ?? "guest", locale, productId] as const,
  /** Product-page spend-goal progress: the bag (and its last quote) plus the product and quantity. */
  spendProgress: (
    zoneCode: string | null,
    customerId: string | null,
    cartId: string | null,
    cartComputedAt: string | null,
    sku: string,
    quantity: number,
  ) =>
    [
      ...promotionKeys.all,
      "spend-progress",
      zoneCode ?? "",
      customerId ?? "guest",
      cartId ?? "",
      cartComputedAt ?? "",
      sku,
      quantity,
    ] as const,
  /** Suggestions for an empty bag, per market and language (headings are translated). */
  emptyBag: (zoneCode: string, languageCode: string) =>
    [...promotionKeys.all, "empty-bag", zoneCode, languageCode] as const,
  /** Public offer builder page (/offers/[code]). */
  offerShop: (code: string, zoneCode: string, locale: string) =>
    [...promotionKeys.all, "offer-shop", code, zoneCode, locale] as const,
};
