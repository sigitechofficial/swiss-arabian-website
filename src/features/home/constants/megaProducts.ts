export type MegaProduct = {
  id: string;
  name: string;
  slug: string;
  /** Live market price; null when the product has none to show. */
  price: number | null;
  /** The price's currency (the market's); null when not known, and `price` is then null. */
  currency: string | null;
  image: string;
  notes?: string;
};
