"use client";

import { toast } from "@/components/ui/Toaster";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { addCartItems } from "@/features/cart/api/cart.service";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { toCatalogProduct } from "@/features/catalog/utils/toCatalogProduct";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { fetchProductCompanions, previewProductCompanions } from "../api/promotions.service";
import { useBrowsedCollectionSlug } from "@/features/merchandising/utils/browsedCollection";
import type { CompanionProduct } from "../types/companions";
import { trackPromotion } from "../utils/promotionAnalytics";
import { readCurrencyCode, roundMoney } from "@/lib/format/money";

export function companionAmount(value: string | null | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value.replace(/[^\d.]/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

/** A companion as a recommended product (product recommendation reports). */
export function companionRef(product: CompanionProduct) {
  return { id: product.productId, sku: product.sku, slug: product.slug };
}

/**
 * A companion as a shared catalog product (for a brand's product card). Its amount is in the
 * market's currency (`currency`); without a known one the card shows no price.
 */
export function companionCard(product: CompanionProduct, currency: string | null): CatalogProduct | null {
  if (!product.slug) return null;
  return toCatalogProduct({
    id: product.productId,
    slug: product.slug,
    title: product.title,
    price: currency ? (companionAmount(product.amount) ?? companionAmount(product.price)) : null,
    currency,
    imageUrl: product.image,
    imageUrls: product.image ? [product.image] : [],
    sku: product.sku,
    isSellable: product.inStock,
    inStock: product.inStock,
    concentration: product.concentration ?? null,
    tags: product.tags ?? [],
    houseCollection: null,
    featuredNote: null,
    fragranceFamilyCodes: product.fragranceFamilyCodes,
    rating: product.rating,
  });
}

type Preview = {
  productId: string;
  key: string;
  before: string | null;
  saving: string | null;
  total: string | null;
  message: string | null;
  ready: boolean;
};

/**
 * "Often bought together" for a product page, shared by every brand (each draws
 * its own): the companion groups, the first group as a pick-and-add bundle (the
 * product and every in-stock bottle of the group pre-selected), a live price preview of the selection, and
 * adding the selection to the bag. Later groups are plain product rows.
 */
export function useProductCompanions({
  productId,
  marketCode,
  omitGroupIds = [],
  omitCollectionSlugs = [],
  maxPieces,
}: {
  productId: string;
  marketCode?: string | null;
  /** Groups the page already shows (e.g. its own "you may also like"). */
  omitGroupIds?: string[];
  /**
   * Collections the page already shows as a rail of their own (its "More from {collection}"):
   * a group of the same collection is left out, so one collection is never offered twice.
   */
  omitCollectionSlugs?: string[];
  /** Most cards in the bundle, this product included; what is left out is never ticked. Unset: all. */
  maxPieces?: number;
}) {
  const t = useShopCopy();
  const browsed = useBrowsedCollectionSlug();
  const query = useQuery({
    queryKey: ["promotion-companions", productId, marketCode ?? "", browsed ?? ""],
    queryFn: () => fetchProductCompanions(productId, browsed),
    enabled: Boolean(productId),
    retry: false,
  });
  const data = query.data;
  const cartId = useCartStore((state) => state.cartId);
  const setCartFromApi = useCartStore((state) => state.setCartFromApi);
  const setCartOpen = useUiStore((state) => state.setCartOpen);
  // Companion amounts are in the selected market's currency (the API sends no code per product).
  const currency = readCurrencyCode(useUiStore((state) => state.catalogContext?.currencyCode));
  const [selected, setSelected] = useState<string[]>([]);
  const [seededFor, setSeededFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);

  const shownCollections = new Set(omitCollectionSlugs.map((slug) => `/collections/${encodeURIComponent(slug)}`));
  const groups = (data?.groups ?? [])
    .filter((group) => !omitGroupIds.includes(group.id) && !(group.seeAllPath && shownCollections.has(group.seeAllPath)))
    .map((group, index) =>
      index === 0 && maxPieces
        ? { ...group, products: group.products.slice(0, maxPieces - (data?.current?.inStock ? 1 : 0)) }
        : group,
    );

  // Pre-select once per product, when its data arrives: the product itself and every in-stock bottle
  // of the first group the page shows, so the shopper sees the set bought together and its combined
  // price (the owner, 2026-12-18 for Sapil, 2026-12-22 for Swiss Arabian). Later changes are the shopper's own.
  if (data && seededFor !== productId) {
    const seed = data.current?.inStock ? [data.current.sku] : [];
    for (const product of groups[0]?.products ?? []) {
      if (product.inStock && !seed.includes(product.sku)) seed.push(product.sku);
    }
    setSelected(seed);
    setSeededFor(productId);
  }

  const products = useMemo(() => {
    const rows = new Map<string, CompanionProduct>();
    if (data?.current) rows.set(data.current.sku, data.current);
    for (const group of data?.groups ?? []) {
      for (const product of group.products) rows.set(product.sku, product);
    }
    return rows;
  }, [data]);

  const chosen = selected.filter((sku) => products.get(sku)?.inStock);
  // Stable key for the current selection; the preview effect reads the SKUs
  // from it so it re-runs only when the selection itself changes.
  const selectionKey = chosen.slice().sort().join("|");

  useEffect(() => {
    // `fresh` below ignores a preview that no longer matches the selection.
    if (!selectionKey) return;
    const skus = selectionKey.split("|");
    let cancel = false;
    const timer = window.setTimeout(() => {
      void previewProductCompanions(
        productId,
        skus.map((sku) => ({ sku })),
      ).then(
        (result) => {
          if (cancel) return;
          setPreview({
            productId,
            key: selectionKey,
            before: result.beforeSavings,
            saving: result.promotionSaving,
            total: result.yourTotal,
            message: result.message,
            ready: result.readyToAdd,
          });
        },
        () => {
          // No price for this selection: say so, and keep "Add" off until it can be worked out.
          if (cancel) return;
          setPreview({ productId, key: selectionKey, before: null, saving: null, total: null, message: t("promotions.previewFailed"), ready: false });
        },
      );
    }, 200);
    return () => {
      cancel = true;
      window.clearTimeout(timer);
    };
  }, [productId, selectionKey, t]);

  const fresh = preview?.key === selectionKey ? preview : null;

  function toggle(sku: string) {
    const product = products.get(sku);
    if (!product?.inStock) return;
    setSelected((current) => {
      const next = current.includes(sku) ? current.filter((item) => item !== sku) : [...current, sku];
      trackPromotion(next.includes(sku) ? "promotion_product_selected" : "promotion_product_removed", {
        market: marketCode,
        surface: "pdp",
      });
      return next;
    });
  }

  const bundle = groups[0];
  const later = groups.slice(1);
  const pieces = [
    ...(data?.current?.inStock ? [data.current] : []),
    ...(bundle?.products ?? []).filter((product) => product.sku !== data?.current?.sku),
  ];
  const subtotal = companionAmount(fresh?.before);
  const total = companionAmount(fresh?.total);
  const discount = subtotal != null && total != null ? Math.max(0, roundMoney(subtotal - total, currency)) : null;
  const ready = Boolean(fresh?.ready) && !busy && chosen.length > 0;

  // What a summary draws at every moment, so its box never shrinks while a price is worked out
  // (owner, 2026-12-26): the last figures of this product's set, null before the server's first
  // answer (the website never adds prices up itself, D56); `working` says they are being worked out.
  // Nothing ticked is 0.
  const working = chosen.length > 0 && !fresh;
  const last = preview?.productId === productId ? preview : null;
  // (An answer without a price is only worth showing while it is the current one.)
  const answered = last && chosen.length > 0 && !(working && last.total == null) ? last : null;
  const unanswered = chosen.length > 0 ? null : 0;
  const shownSubtotal = answered ? companionAmount(answered.before) : unanswered;
  const shownTotal = answered ? companionAmount(answered.total) : unanswered;
  const shownDiscount = shownSubtotal != null && shownTotal != null ? Math.max(0, roundMoney(shownSubtotal - shownTotal, currency)) : null;
  const summary = {
    working,
    subtotal: shownSubtotal,
    total: shownTotal,
    discount: shownDiscount,
    // Words only for a saving or a price that did not load: "no saving" is not worth a line (owner, 2026-12-26).
    message: shownDiscount === 0 ? null : (answered?.message ?? null),
  };

  function addSelected() {
    if (!ready) return;
    setBusy(true);
    void addCartItems(
      chosen.map((sku) => ({ sku, quantity: 1 })),
      cartId,
    )
      .then((cart) => {
        setCartFromApi(cart);
        setCartOpen(true);
        trackPromotion("promotion_multi_add", { market: marketCode, surface: "pdp" });
      })
      .catch((error: unknown) => toast(getUserFacingErrorMessage(error, t("promotions.addFailed")), "error"))
      .finally(() => setBusy(false));
  }

  return {
    /** Still loading: show nothing yet. */
    pending: query.isPending,
    /** Failed, empty, or every group left out: the page's fallback. */
    empty: query.isError || !data || groups.length === 0,
    data,
    currency,
    bundle,
    later,
    pieces,
    selected,
    toggle,
    message: fresh?.message ?? null,
    subtotal,
    total,
    discount,
    summary,
    ready,
    busy,
    addSelected,
  };
}
