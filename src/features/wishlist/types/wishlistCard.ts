import type { HomeProductBadge } from "@/features/home/types/home";

/** A saved product as the wishlist card shows it. */
export type ProductCardModel = {
  id: string;
  name: string;
  price: number | null;
  image: string | null;
  images?: string[];
  slug: string;
  badge?: HomeProductBadge;
  /** The price's currency; missing or null when not known (the card then shows no price). */
  currency?: string | null;
  variantId?: string;
  sku?: string;
};
