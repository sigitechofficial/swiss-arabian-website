"use client";

import { toast } from "@/components/ui/Toaster";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import { fetchProductBySlug } from "@/features/catalog/api/catalog.service";
import { useUiStore } from "@/stores/useUiStore";
import type { CartAddOutcome } from "../api/optimisticCart";
import { useAddToCart } from "./useAddToCart";

type CatalogAddOpts = {
  slug: string;
  title: string;
  imageUrl?: string;
  price?: number;
  family?: string;
};

/**
 * Resolve a static card product to a real catalog variant/SKU before
 * add-to-cart, so the cart never receives mock ids or a hardcoded currency.
 */
export function useAddCatalogProduct() {
  const { addToCart } = useAddToCart();
  const marketId = useUiStore((s) => s.selectedMarketId);
  const zoneCode = marketId?.trim() || "";

  /**
   * How the add ended (UAE-G248): ADDED; REFUSED when this product cannot be ordered here (not sold in
   * the market, no price, the cart refused it); FAILED when it could not be done now (no connection,
   * a server error), which never means the product is unavailable.
   */
  return async (opts: CatalogAddOpts): Promise<CartAddOutcome> => {
    if (!zoneCode) {
      toast(pageTranslator()("error.productNotPurchasable"), "error");
      return "FAILED";
    }
    let product: Awaited<ReturnType<typeof fetchProductBySlug>>;
    try {
      product = await fetchProductBySlug(opts.slug, zoneCode);
    } catch {
      toast(pageTranslator()("error.unreachable"), "error");
      return "FAILED";
    }
    if (!product || (!product.variantId && !product.sku)) {
      toast(pageTranslator()("error.productNotPurchasable"), "error");
      return "REFUSED";
    }

    const price = product.price ?? opts.price;
    if (price == null) {
      toast(pageTranslator()("error.productNotPurchasable"), "error");
      return "REFUSED";
    }

    const { outcome } = await addToCart({
      sku: product.sku,
      variantId: product.variantId || product.id,
      slug: product.slug,
      title: product.title || opts.title,
      imageUrl: product.imageUrl ?? opts.imageUrl,
      price,
      currency: product.currency,
      quantity: 1,
    });
    // The cart's own answer, not the early line: an item it refuses (out of stock) is not added.
    return outcome;
  };
}
