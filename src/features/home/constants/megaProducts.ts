import type { Markdown } from "@/features/catalog/utils/priceSummary";

export type MegaProduct = {
  id: string;
  name: string;
  slug: string;
  /** Live market price; null when the product has none to show. */
  price: number | null;
  /** The price's currency (the market's); null when not known, and `price` is then null. */
  currency: string | null;
  /** The server's markdown (was-price), shown with the price by the one display rule (D56). */
  markdown?: Markdown | null;
  image: string;
  notes?: string;
};
