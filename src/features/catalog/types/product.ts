import type { ProductBadge } from "../constants/productBadges";
import type { Markdown } from "../utils/priceSummary";
import type { ProductSeoPackage } from "@/lib/seo/productSeo";
import type { StorefrontPdpMetafields } from "./pdpMetafields";
import type { StorefrontMetafield } from "./storefrontMetafields";
import type { StorefrontPdpReviews } from "./pdpReviews";
import type { StorefrontShippingPromise } from "./pdpShipping";
import type { ProductSet } from "./pdpBundles";

export type ProductSummary = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  price: number | null;
  /**
   * The ISO 4217 code of `price` (the market's currency). Null only when the API sent no currency
   * for the product or its market; `price` is then null too (see `readSellingMoney`).
   */
  currency: string | null;
  imageUrl?: string | null;
  imageUrls?: string[];
  sku?: string;
  variantId?: string;
  isSellable?: boolean;
  isVisible?: boolean;
  sellabilityStatus?: string;
  inStock?: boolean;
  availableQty?: number;
  /** "Only 3 left": the market's exact stock when it is low (the backend's rule, UAE-G103). */
  fewLeft?: number;
  blockReasons?: string[];
  /** Raw catalog tags (filters, search). The card badge is `merchBadge`, decided by the backend. */
  tags?: string[];
  /**
   * The card's "New" / "Best seller" chip, from the market's badge rules in the admin (UAE-G645);
   * null = none. The website keeps no badge rules of its own.
   */
  merchBadge?: ProductBadge | null;
  /** The card's stars (average out of 5, number of reviews); null = none to show. */
  rating?: { average: number; count: number } | null;
  concentration?: "extrait" | "edp" | null;
  houseCollection?: string | null;
  featuredNote?: string | null;
  /** Server-side fragrance_family_text codes (not PDP pyramid notes). */
  fragranceFamilyCodes?: string[];
  /** Who the scent is for, as set in the admin; null when not set. */
  targetGender?: "MEN" | "WOMEN" | "UNISEX" | null;
  /** The bottle's type and size as the shop writes it ("EDP - 75ML"); null when not set. */
  formatLabel?: string | null;
  /** One fragrance in other bottles or sizes shares this code (linked in the admin); null = on its own. */
  scentGroupCode?: string | null;
  /**
   * Pastel behind the product photo (design token key: pink, peach, butter,
   * mint, sky, lilac, sand, sage, lime), set in admin or derived from the
   * bottle colour. Null/absent: the brand's default tile.
   */
  tileColor?: string | null;
  /** The bottle's own colour (a "#rrggbb" hex) as set in the admin; null when not set. */
  bottleColor?: string | null;
  /** The server's markdown: was-price and whole percentage off (UAE-G450); null = no markdown. */
  markdown?: Markdown | null;
  /** Full price before a markdown (struck out next to `price`): the markdown's was-price. */
  compareAtPrice?: number | null;
};

export type ProductCollectionRef = {
  name: string;
  slug: string;
  isFeatured?: boolean;
};

export type ProductDetail = ProductSummary & {
  description: string;
  /** The product's own page design (admin → product → Page design, as Shopify's theme template); null = the
   *  market's choice under Website → Page designs → Product. */
  pageTemplate?: "design-1" | "design-2" | null;
  seoTitle?: string;
  seoDescription?: string;
  /** Admin product SEO package (canonical, robots, social, structured data). */
  seo?: ProductSeoPackage | null;
  variantId: string;
  brandName?: string;
  collections?: ProductCollectionRef[];
  /**
   * The product's own collection in this market (the API's single pick): the breadcrumb and
   * "More from …" use it unless the shopper is browsing another collection it is in (UAE-G183).
   */
  rangeCollection?: ProductCollectionRef | null;
  pdpMetafields?: StorefrontPdpMetafields;
  /** Typed website-visible fields (`metafields`, UAE-G1145); empty from older backends. */
  metafields?: StorefrontMetafield[];
  prVideo?: { url: string; name: string | null };
  shippingPromise?: StorefrontShippingPromise | null;
  /** False: this product has no cash on delivery here, whatever the market offers (product page only). */
  codAllowed?: boolean;
  /** True: the market takes no returns of this product (product page only). */
  notReturnable?: boolean;
  reviews?: StorefrontPdpReviews | null;
  /** A pre-packed set: what each set variant contains in the market and what it is worth. */
  sets?: ProductSet[];
};
