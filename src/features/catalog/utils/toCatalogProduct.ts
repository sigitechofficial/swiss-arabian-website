import type { ProductSummary } from "../types/product";
import type { CatalogProduct } from "../constants/catalogProducts";

/**
 * API product → catalog card model. Every fact comes from the API: a product
 * the API sends no concentration, house collection or featured note for has
 * none (never guessed from its name), so shoppers only see what the store
 * actually holds (UAE-G219). Listing cards carry no rating or sales figure:
 * the browser cannot sort by them (UAE-G363).
 */
export function toCatalogProduct(product: ProductSummary): CatalogProduct {
  const concentration =
    product.concentration === "edp" || product.concentration === "extrait"
      ? product.concentration
      : null;
  return {
    ...product,
    concentration,
    collection: product.houseCollection ?? "",
    note: product.featuredNote ?? "",
  };
}

export function toCatalogProducts(products: readonly ProductSummary[]): CatalogProduct[] {
  return products.map((product) => toCatalogProduct(product));
}
