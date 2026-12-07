import type { Translator } from "@/lib/i18n/messages";
import type { ProductSummary } from "../types/product";

/** Concentrations the store can send for a product (`edp`, `extrait`). */
export type Concentration = "extrait" | "edp";

/** A product card on a listing: the API product plus its listing facets. */
export type CatalogProduct = ProductSummary & {
  concentration: Concentration | null;
  collection: string;
  note: string;
};

/** A concentration's name in the shopper's language. */
export function concentrationLabel(
  t: Translator,
  code: Concentration,
): string {
  return code === "edp" ? t("catalog.concentration.edp") : t("catalog.concentration.extrait");
}

export type SortOption =
  | "featured"
  | "newest"
  | "price-asc"
  | "price-desc";

export function sortCatalogProducts(
  products: CatalogProduct[],
  sort: SortOption,
): CatalogProduct[] {
  const sorted = [...products];
  switch (sort) {
    case "newest":
      return sorted.reverse();
    case "price-asc":
      return sorted.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    case "price-desc":
      return sorted.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    case "featured":
    default:
      return sorted;
  }
}
