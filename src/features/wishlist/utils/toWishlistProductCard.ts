import type { ProductCardModel } from "@/features/home/components/ProductCard";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { toCatalogProduct } from "@/features/catalog/utils/toCatalogProduct";
import { resolveCatalogImageUrl } from "@/features/catalog/utils/resolveCatalogImageUrl";
import type { StorefrontWishlistProductSummaryView } from "../types/wishlist";
import { readSellingMoney, type SellingMoney } from "@/features/catalog/utils/priceSummary";

/** The saved product's price in its market currency (the summary's, else the item's); none without one. */
export function wishlistPrice(product: StorefrontWishlistProductSummaryView): SellingMoney {
  return readSellingMoney(product.priceSummary, product.currency);
}

/**
 * Wishlist summary → the catalog card model, so saved items render with the
 * exact card used on the products page. The wishlist API has no subtitle, so
 * none is shown (never borrowed from the design-time catalog, UAE-G219).
 */
export function toWishlistCatalogProduct(
  product: StorefrontWishlistProductSummaryView,
): CatalogProduct | null {
  if (!product.slug) return null;
  const image = resolveCatalogImageUrl(product.image);
  const { price, currency } = wishlistPrice(product);
  return toCatalogProduct({
    id: product.productId,
    slug: product.slug,
    title: product.name,
    price,
    currency,
    imageUrl: image,
    imageUrls: image ? [image] : [],
    sku: product.sku ?? undefined,
    variantId: product.variantId ?? undefined,
    isSellable: product.isSellable,
    isVisible: product.isVisible,
    sellabilityStatus: product.sellabilityStatus ?? undefined,
  });
}

export function toWishlistProductCard(
  product: StorefrontWishlistProductSummaryView,
): ProductCardModel | null {
  if (!product.slug) return null;
  const image = resolveCatalogImageUrl(product.image);
  const { price, currency } = wishlistPrice(product);
  return {
    id: product.productId,
    name: product.name,
    family: product.sku || "Swiss Arabian",
    price,
    image,
    images: image ? [image] : [],
    slug: product.slug,
    currency,
    variantId: product.variantId ?? undefined,
    sku: product.sku ?? undefined,
  };
}
