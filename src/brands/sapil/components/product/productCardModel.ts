import type { ShopLocale } from "@/lib/i18n/locales";
import type { ProductSummary } from "@/features/catalog/types/product";
import { SAPIL_PASTELS, type SapilPastel } from "../../ui/shared";
import { productDisplayPrice, type DisplayPrice } from "@/features/catalog/utils/displayPrice";
import { formatSapilPrice } from "../shared/money";
import type { SapilTranslator } from "../../i18n/SapilCopy";

/** Tile when the API has no colour for a product (v9's neutral "beige" tile). */
export const DEFAULT_TILE: SapilPastel = "sand";

/** The product's pastel: the API's `tileColor` when it is one of the nine, else the neutral tile. */
export function productTile(product: Pick<ProductSummary, "tileColor">): SapilPastel {
  const key = product.tileColor?.trim().toLowerCase();
  return key && (SAPIL_PASTELS as readonly string[]).includes(key) ? (key as SapilPastel) : DEFAULT_TILE;
}

/** The "−30%" badge: the server's markdown percentage (UAE-G450); null: not marked down. */
export function discountPercent(product: Pick<ProductSummary, "markdown">): number | null {
  return product.markdown ? product.markdown.percentOff : null;
}

export type ProductGender = "her" | "him" | "unisex";

const GENDER_TAGS: Record<string, ProductGender> = {
  her: "her",
  "for her": "her",
  women: "her",
  woman: "her",
  female: "her",
  him: "him",
  "for him": "him",
  men: "him",
  man: "him",
  male: "him",
  unisex: "unisex",
};

/**
 * Who the scent is for, from the product's catalog tags ("Women", "For Him",
 * "Unisex" …). Null when untagged. A gender facet on the listing API will
 * replace this (see docs/sapil/pages/catalog.md).
 */
export function productGender(product: Pick<ProductSummary, "tags">): ProductGender | null {
  for (const tag of product.tags ?? []) {
    const key = tag.trim().toLowerCase().replace(/^gender[:_ ]/, "");
    if (GENDER_TAGS[key]) return GENDER_TAGS[key];
  }
  return null;
}

/** Gift sets show the whole box (no zoom), like v9's `.card.gift`. */
export function productShape(product: Pick<ProductSummary, "tags" | "title">): "bottle" | "gift" {
  const text = [...(product.tags ?? []), product.title].join(" ").toLowerCase();
  return /gift ?set|giftset/.test(text) ? "gift" : "bottle";
}

/** Sold but not buyable right now (price known). */
export function isOutOfStock(product: Pick<ProductSummary, "price" | "isSellable" | "inStock">): boolean {
  return product.price != null && (product.isSellable === false || product.inStock === false);
}

/** The two pill tags: kind (EDP / Extrait) and who it is for, when known. */
export function productTags(
  product: Pick<ProductSummary, "concentration" | "tags">,
  t: SapilTranslator,
): string[] {
  const tags: string[] = [];
  if (product.concentration === "edp") tags.push(t("product.kindEdp"));
  else if (product.concentration === "extrait") tags.push(t("product.kindExtrait"));
  const gender = productGender(product);
  if (gender) {
    tags.push(gender === "her" ? t("product.tagHer") : gender === "him" ? t("product.tagHim") : t("product.tagUnisex"));
  }
  return tags;
}

export type SapilCardModel = {
  name: string;
  href: string;
  image: string | null;
  tile: SapilPastel;
  price: string;
  /** The shopper's price is not known yet (`DisplayPrice.pending`): the card shows a placeholder the size of `price`. */
  pricePending?: boolean;
  was?: string;
  /** The server's markdown percentage; null: not marked down (no badge). */
  discountPercent: number | null;
  tags: string[];
  shape: "bottle" | "gift";
  outOfStock: boolean;
  /** No price: the product can't be bought or added. */
  unavailable: boolean;
};

/**
 * Shared product summary → the design-system `ProductCard`'s values.
 *
 * `price`: the product's display price for this shopper (`useProductDisplayPrice`: list, markdown
 * and automatic discount joined by the one rule, D56). Left out, the card shows the catalogue price
 * and markdown only. The card never works out a price itself.
 */
export function toSapilCardModel(
  product: ProductSummary,
  t: SapilTranslator,
  locale: ShopLocale,
  price: DisplayPrice | null = productDisplayPrice(product, null),
): SapilCardModel {
  // No price, or no known currency: the card reads "unavailable", never a price in a guessed currency.
  return {
    name: product.title,
    href: `/products/${product.slug}`,
    image: product.imageUrl ?? product.imageUrls?.[0] ?? null,
    tile: productTile(product),
    price: price == null ? t("product.unavailable") : formatSapilPrice(price.now, price.currency, locale),
    pricePending: price?.pending === true,
    was: price?.was != null && !price.pending ? formatSapilPrice(price.was, price.currency, locale) : undefined,
    // The badge is the server's markdown percentage, only while the markdown is the price shown.
    discountPercent: price?.pending ? null : (price?.percentOff ?? null),
    tags: productTags(product, t),
    shape: productShape(product),
    outOfStock: isOutOfStock(product),
    unavailable: price == null,
  };
}
