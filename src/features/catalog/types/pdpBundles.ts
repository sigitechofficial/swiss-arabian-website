/** A piece of a pre-packed set, as the product page shows it (backend `bundles[].components[]`). */
export type ProductSetPiece = {
  variantId: string;
  quantity: number;
  /** Price of one piece in the market; null when it is not priced there. */
  unitPrice: number | null;
  /**
   * The piece's product as its card shows it in the market. Null when the market does not show
   * that product: nothing about it is told to shoppers.
   */
  product: { name: string; slug: string | null; imageUrl: string | null } | null;
};

/**
 * What a pre-packed set (gift set, experience set) contains in the market and what it is worth
 * (backend `bundles[]`, UAE-G81). `componentsTotal`, `saving` and `savingPercent` are only set when
 * the set and every piece are shown, sellable and priced there (`valueStatus` SAVING or NO_SAVING).
 */
export type ProductSet = {
  /** The set variant these contents belong to. */
  variantId: string;
  valueStatus: "SAVING" | "NO_SAVING" | "UNKNOWN";
  currency: string;
  componentsTotal: number | null;
  saving: number | null;
  savingPercent: number | null;
  pieces: ProductSetPiece[];
};
