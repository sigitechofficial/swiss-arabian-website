"use client";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import type { DisplayPriceInput } from "@/features/catalog/utils/displayPrice";
import { useProductDisplayPrice } from "./useProductDisplayPrice";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { useResetOnChange } from "@/hooks/useResetOnChange";
import { shopperGet, shopperPost } from "@/lib/api/apiClient";
import { addCartItems, storefrontCartQuery } from "@/features/cart/api/cart.service";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { promotionKeys } from "../api/promotions.keys";
import type { DiscoveryOffer } from "../types/discovery";
import { rememberEmptyOrigin } from "../utils/emptyBagMemory";
import { trackPromotion } from "../utils/promotionAnalytics";

export type OfferShopProduct = {
  productId: string;
  variantId: string | null;
  sku: string;
  slug: string | null;
  title: string;
  image: string | null;
  price: string | null;
  amount: string | null;
  inStock: boolean;
  /** The shop card's own fields, drawn by the shop card's code (CardScent, CardFactsLine). */
  fragranceFamilyCodes?: string[];
  rating?: { average: number; count: number } | null;
  formatLabel?: string | null;
  targetGender?: "MEN" | "WOMEN" | "UNISEX" | null;
};

export type OfferShopGroup = {
  id: string;
  name: string;
  requiredQuantity: number | null;
  selectionMode: "replace" | "many";
  products: OfferShopProduct[];
  /**
   * O1: the shopper's bag pieces that already count for this group (the server asks the engine).
   * `filled` counts only pieces that can still be bought; an out-of-stock one has `inStock: false`.
   */
  inBag?: OfferShopInBag | null;
};

export type OfferShopInBagLine = {
  sku: string;
  productId: string | null;
  name: string | null;
  imageUrl: string | null;
  quantity: number;
  inStock: boolean;
};

export type OfferShopInBag = { filled: number; lines: OfferShopInBagLine[] };

/**
 * One place of the offer's tray (one per piece a group needs): a piece already in the bag (O1),
 * a pick, or an empty place (`current`: the next one to fill). Both brands draw these.
 */
export type OfferTrayPlace = {
  group: OfferShopGroup;
  index: number;
  bagPiece?: OfferShopInBagLine;
  chosen?: OfferSelection;
  current: boolean;
};

/** The tray: the bag's pieces take each group's first places, then the picks, then empty places. */
export function offerTrayPlaces(
  groups: OfferShopGroup[],
  selections: OfferSelection[],
  activeId: string | undefined,
): OfferTrayPlace[] {
  return groups.flatMap((group) => {
    const inBag = (group.inBag?.lines ?? [])
      .filter((line) => line.inStock)
      .flatMap((line) => Array.from({ length: Math.max(1, line.quantity) }, () => line))
      .slice(0, bagFilled(group));
    const picks = selections
      .filter((row) => row.groupId === group.id)
      .flatMap((row) => Array.from({ length: Math.max(1, row.quantity) }, () => row));
    const size = Math.max(group.requiredQuantity ?? 1, inBag.length, 1);
    return Array.from({ length: size }, (_, index) => {
      const bagPiece = inBag[index];
      const chosen = index >= inBag.length ? picks[index - inBag.length] : undefined;
      return {
        group,
        index,
        ...(bagPiece ? { bagPiece } : {}),
        ...(chosen ? { chosen } : {}),
        current: activeId === group.id && !bagPiece && !chosen && index === inBag.length + picks.length,
      };
    });
  });
}

/** How many of the group's places the bag already fills. */
export function bagFilled(group: OfferShopGroup): number {
  return Math.max(0, group.inBag?.filled ?? 0);
}

/**
 * O1: picks never exceed what a group still needs once its bag pieces count (picks restored from
 * this session, or made before the bag changed in another tab).
 */
export function trimToRoom(groups: OfferShopGroup[], rows: OfferSelection[]): OfferSelection[] {
  const room = new Map(
    groups.map((group) => [
      group.id,
      group.requiredQuantity == null ? Number.POSITIVE_INFINITY : group.requiredQuantity - bagFilled(group),
    ]),
  );
  return rows.flatMap((row) => {
    const left = room.get(row.groupId) ?? 0;
    if (left <= 0) return [];
    const quantity = Math.min(row.quantity, left);
    room.set(row.groupId, left - quantity);
    return [{ ...row, quantity }];
  });
}

/** Wording the offer itself carries (set in the admin, in the page's language). */
export type OfferShopCopy = {
  choose: string;
  remove: string;
  replace: string;
  tray: string;
  soldOut?: string;
  add: string;
  completed?: string;
  current?: string;
  next?: string;
  before: string;
  saving: string;
  offerSaving?: string;
  otherSavings?: string;
  totalSavings?: string;
  total: string;
  search: string;
};

export type OfferShopPayload = {
  available: true;
  offer: DiscoveryOffer;
  groups: OfferShopGroup[];
  copy: OfferShopCopy;
};

export type OfferSelection = { groupId: string; sku: string; quantity: number };

export type OfferPreview = {
  beforeSavings: string;
  offerSaving?: string | null;
  otherSavings?: string | null;
  totalSavings?: string | null;
  promotionSaving?: string | null;
  yourTotal: string;
  subtotalAmount?: string | null;
  savingsAmount?: string | null;
  totalAmount?: string | null;
  message: string;
  readyToAdd: boolean;
  /** O1: the amounts are the bag plus the picks (the page was asked with the bag). */
  includesBag?: boolean;
  unavailable: Array<{ groupId: string; sku: string }>;
};

export function moneyNumber(value: string | null | undefined): number | null {
  if (value == null || String(value).trim() === "") return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

/**
 * An offer piece as the one display-price rule reads it (D56): its product id and its amount in the
 * market currency, so the piece shows this shopper's price like every product card. Null when the
 * amount or the market's currency is not known (the piece then shows the API's own price text).
 */
export function offerProductDisplayInput(product: OfferShopProduct, currency: string | null): (DisplayPriceInput & { id: string }) | null {
  const amount = moneyNumber(product.amount);
  return amount == null || !currency ? null : { id: product.productId, price: amount, currency };
}

/**
 * An offer piece's price, by the one rule: this shopper's price now and what it was (struck), or the
 * API's own price text when the amount or currency is not known (never a guessed currency).
 */
export function useOfferProductPrice(
  product: OfferShopProduct,
  currency: string | null,
): { now: number; was: number | null; currency: string; pending: boolean } | { text: string | null } {
  const input = offerProductDisplayInput(product, currency);
  const shown = useProductDisplayPrice(input);
  return shown
    ? { now: shown.now, was: shown.was, currency: shown.currency, pending: shown.pending === true }
    : { text: input ? null : product.price };
}

function storageKey(market: string, code: string) {
  return `swiss-offer:${market}:${code}`;
}

function readSelections(key: string): OfferSelection[] {
  try {
    const raw = JSON.parse(sessionStorage.getItem(key) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const groupId = String((item as { groupId?: unknown }).groupId || "");
      const sku = String((item as { sku?: unknown }).sku || "");
      const quantity = Math.floor(Number((item as { quantity?: unknown }).quantity));
      if (!groupId || !sku || !Number.isFinite(quantity) || quantity < 1) return [];
      return [{ groupId, sku, quantity }];
    });
  } catch {
    return [];
  }
}

function keepSellable(groups: OfferShopGroup[], rows: OfferSelection[]): OfferSelection[] {
  return rows.flatMap((row) => {
    const group = groups.find((item) => item.id === row.groupId);
    const product = group?.products.find((item) => item.sku === row.sku && item.inStock);
    if (!group || !product) return [];
    const cap = group.requiredQuantity ?? 20;
    return [{ ...row, quantity: Math.min(row.quantity, cap) }];
  });
}

/**
 * One saving row under the offer's price: this offer's own saving. `amount` is the number when the
 * page can format it itself; `text` is the API's money text.
 */
export type OfferSavingRow = { kind: "offer"; amount: number | null; text: string };

/** A money text's number (money text uses Latin digits, platform rule): "AED 1,180.20" → 1180.2. */
function moneyTextNumber(text: string | null | undefined): number | null {
  const digits = text?.replace(/[^0-9.]/g, "") ?? "";
  if (!digits || !/[0-9]/.test(digits)) return null;
  const value = Number(digits);
  return Number.isFinite(value) ? value : null;
}

/**
 * This offer's own saving on the picked pieces (QA-108). Other offers that also apply (a spend
 * ladder, an order discount) are left out: shown inside the bundle box they read as if the bundle
 * already saved something; the bag names them.
 */
export function offerOwnSaving(
  preview: OfferPreview | null | undefined,
  savings: number | null,
): number | null {
  if (!preview) return null;
  if (!preview.otherSavings?.trim()) return savings != null && savings > 0 ? savings : null;
  const own = moneyTextNumber(preview.offerSaving);
  return own != null && own > 0 ? own : null;
}

/** The saving row of a priced selection: this offer's own saving only (QA-108). */
export function offerSavingRows(
  preview: OfferPreview | null | undefined,
  savings: number | null,
): OfferSavingRow[] {
  const own = offerOwnSaving(preview, savings);
  if (own == null) return [];
  return [{ kind: "offer", amount: own, text: preview?.offerSaving?.trim() ?? "" }];
}

function offerTotal(preview: OfferPreview | null | undefined): number | null {
  const subtotal = moneyNumber(preview?.subtotalAmount);
  if (subtotal == null) return moneyNumber(preview?.totalAmount);
  const own = offerOwnSaving(preview, moneyNumber(preview?.savingsAmount));
  return Math.round((subtotal - (own ?? 0)) * 1000) / 1000;
}

/** The picks a quote was asked for, order-free. */
function selectionKey(rows: OfferSelection[]): string {
  return rows
    .map((row) => `${row.groupId}~${row.sku}~${row.quantity}`)
    .sort()
    .join("|");
}

export type OfferShopState = ReturnType<typeof useOfferShop>;

/**
 * An offer link (/offers/[code]) as a bundle builder, for every brand's view:
 * the offer's groups and products for the market + language, the shopper's
 * picks (kept per offer and market for the session), the API's price preview,
 * and adding every pick to the bag in one go (then the bag opens).
 */
export function useOfferShop(code: string) {
  // The shopper's picks as made; `selections` (below) keeps them to what the groups still need once
  // the bag's pieces count (O1), so a bag re-read trims them without another render.
  const [rawSelections, setSelections] = useState<OfferSelection[]>([]);
  // QA-116: a quote belongs to the picks it was asked for (`key`). A newer pick makes it stale:
  // its figures stay with a sweep, but its words and "ready" never stand for the new picks, and a
  // late answer for older picks never replaces a newer one.
  const [fetchedPreview, setFetchedPreview] = useState<{ key: string; data: OfferPreview } | null>(null);
  const latestKey = useRef("");
  const [adding, setAdding] = useState(false);
  const [addFailed, setAddFailed] = useState(false);
  const opened = useRef(false);
  const locale = useShopLocale();
  const setCartFromApi = useCartStore((state) => state.setCartFromApi);
  const cartId = useCartStore((state) => state.cartId);
  // O1: the bag's contents, so the page re-reads which pieces are already in it when the bag
  // changes here; another tab's change is read on focus.
  const bagSignature = useCartStore((state) =>
    state.lines.map((line) => `${line.variantId}:${line.quantity}`).join(","),
  );
  const setCartOpen = useUiStore((state) => state.setCartOpen);
  const zoneCode = useUiStore((state) => state.catalogContext?.zoneCode) ?? "";
  const currency = useMarketCurrency();

  // Offer page data (market + locale scoped); React Query owns loading/error.
  const shopQuery = useQuery({
    queryKey: [...promotionKeys.offerShop(code, zoneCode, locale), cartId ?? "", bagSignature],
    queryFn: () => {
      const params = storefrontCartQuery({ cartId });
      params.set("locale", locale);
      return shopperGet<OfferShopPayload | { available: false }>(
        `/storefront/promotions/offers/${encodeURIComponent(code)}?${params.toString()}`,
      );
    },
    enabled: Boolean(zoneCode),
    // The shopper may have changed the bag in another tab.
    refetchOnWindowFocus: true,
    // Keep showing the page while the bag is re-read.
    placeholderData: (previous) => previous,
  });
  const shop = shopQuery.data && "offer" in shopQuery.data ? shopQuery.data : null;
  const selections = useMemo(
    () => (shop ? trimToRoom(shop.groups, rawSelections) : rawSelections),
    [shop, rawSelections],
  );
  const missing = shopQuery.isSuccess && !shop;
  const loadError = shopQuery.isError;

  // Restore the shopper's picks for this offer/market (sessionStorage) when
  // the offer loads; the query only runs in the browser.
  const selectionsKey = shop ? storageKey(shop.offer.marketCode, code) : "";
  useResetOnChange(selectionsKey, () => {
    setSelections(shop ? trimToRoom(shop.groups, keepSellable(shop.groups, readSelections(selectionsKey))) : []);
    setFetchedPreview(null);
  });

  useEffect(() => {
    if (!selectionsKey) return;
    sessionStorage.setItem(selectionsKey, JSON.stringify(selections));
  }, [selectionsKey, selections]);

  useEffect(() => {
    if (!shop || opened.current) return;
    opened.current = true;
    if (shop.offer.mechanic === "SET_BUNDLE") {
      rememberEmptyOrigin(shop.offer.marketCode, shop.offer.campaignCode);
    }
    trackPromotion("promotion_builder_opened", {
      campaignId: shop.offer.campaignId,
      campaignCode: shop.offer.campaignCode,
      mechanic: shop.offer.mechanic,
      market: shop.offer.marketCode,
      brand: null,
      surface: "offer",
    });
  }, [shop]);

  useEffect(() => {
    if (!shop || selections.length === 0) return;
    const key = selectionKey(selections);
    latestKey.current = key;
    const handle = window.setTimeout(() => {
      const params = storefrontCartQuery({ cartId });
      shopperPost<OfferPreview | { available: false }>(
        `/storefront/promotions/offers/${encodeURIComponent(code)}/preview?${params.toString()}`,
        { locale, selections },
      )
        .then((data) => {
          if (!data || !("yourTotal" in data) || key !== latestKey.current) return;
          setFetchedPreview({ key, data });
          if (data.unavailable.length) {
            setSelections((current) =>
              current.filter(
                (row) =>
                  !data.unavailable.some((gone) => gone.groupId === row.groupId && gone.sku === row.sku),
              ),
            );
          }
        })
        .catch(() => {
          if (key === latestKey.current) setFetchedPreview(null);
        });
    }, 350);
    return () => window.clearTimeout(handle);
  }, [shop, selections, code, locale, cartId]);

  // No picks, no price preview (an older preview must not linger). `preview` is the quote for the
  // current picks only; `shownPreview` keeps the last one's figures while a newer one is on its way.
  const currentKey = selectionKey(selections);
  const fresh = fetchedPreview?.key === currentKey ? fetchedPreview.data : null;
  const preview = selections.length > 0 ? fresh : null;
  const shownPreview = selections.length > 0 ? (fetchedPreview?.data ?? null) : null;
  const pending = selections.length > 0 && !fresh;

  const productsBySku = useMemo(() => {
    const map = new Map<string, OfferShopProduct>();
    for (const group of shop?.groups ?? []) {
      for (const product of group.products) map.set(`${group.id}:${product.sku}`, product);
    }
    return map;
  }, [shop]);

  const status: "loading" | "error" | "missing" | "ready" =
    !zoneCode || (!shop && !missing && !loadError)
      ? "loading"
      : loadError
        ? "error"
        : missing || !shop
          ? "missing"
          : "ready";

  const track = (event: "promotion_product_selected" | "promotion_product_removed" | "promotion_multi_add") => {
    if (!shop) return;
    trackPromotion(event, {
      campaignId: shop.offer.campaignId,
      campaignCode: shop.offer.campaignCode,
      mechanic: shop.offer.mechanic,
      market: shop.offer.marketCode,
      surface: "offer",
    });
  };

  /**
   * A pick. One-piece groups swap their pick. In a group of several pieces the same product may be
   * picked again (QA-117, the owner: "Yes, allow repeats"; the engine counts every unit of a line): it
   * adds one more, up to the group's free places. A full group takes nothing more.
   */
  function choose(group: OfferShopGroup, product: OfferShopProduct) {
    if (!product.inStock) return;
    setSelections((raw) => {
      const current = shop ? trimToRoom(shop.groups, raw) : raw;
      if (group.selectionMode === "replace") {
        return [...current.filter((row) => row.groupId !== group.id), { groupId: group.id, sku: product.sku, quantity: 1 }];
      }
      const inGroup =
        bagFilled(group) + current.filter((row) => row.groupId === group.id).reduce((sum, row) => sum + row.quantity, 0);
      if (group.requiredQuantity != null && inGroup >= group.requiredQuantity) return current;
      const existing = current.find((row) => row.groupId === group.id && row.sku === product.sku);
      return existing
        ? current.map((row) => (row === existing ? { ...row, quantity: row.quantity + 1 } : row))
        : [...current, { groupId: group.id, sku: product.sku, quantity: 1 }];
    });
    track("promotion_product_selected");
  }

  /** Takes ONE piece of a pick back out (QA-117); the pick goes when none is left. */
  function removeSelection(groupId: string, sku: string) {
    setSelections((raw) =>
      (shop ? trimToRoom(shop.groups, raw) : raw).flatMap((item) => {
        if (item.groupId !== groupId || item.sku !== sku) return [item];
        return item.quantity > 1 ? [{ ...item, quantity: item.quantity - 1 }] : [];
      }),
    );
    track("promotion_product_removed");
  }

  /** How many of a product are in a group's picks. */
  const pickedCount = (groupId: string, sku: string) =>
    selections.filter((row) => row.groupId === groupId && row.sku === sku).reduce((sum, row) => sum + row.quantity, 0);

  async function addSelected() {
    if (!preview?.readyToAdd || adding) return;
    setAdding(true);
    setAddFailed(false);
    try {
      const cart = await addCartItems(
        selections.map((row) => ({ sku: row.sku, quantity: row.quantity })),
        cartId,
      );
      setCartFromApi(cart);
      // The picks are in the bag now; the page re-reads them as "In your bag".
      setSelections([]);
      setFetchedPreview(null);
      setCartOpen(true);
      track("promotion_multi_add");
    } catch {
      setAddFailed(true);
    } finally {
      setAdding(false);
    }
  }

  /** Picks plus the bag's pieces that count (O1). */
  const groupHave = (group: OfferShopGroup) =>
    bagFilled(group) +
    selections.filter((row) => row.groupId === group.id).reduce((sum, row) => sum + row.quantity, 0);
  const groupFilled = (group: OfferShopGroup) => {
    const have = groupHave(group);
    return group.requiredQuantity ? have >= group.requiredQuantity : have > 0;
  };
  const isSelected = (groupId: string, sku: string) =>
    selections.some((row) => row.groupId === groupId && row.sku === sku);
  const unfilled = shop ? shop.groups.filter((group) => !groupFilled(group)) : [];
  const activeId = unfilled[0]?.id ?? shop?.groups[0]?.id;
  // QA-104: progress counts pieces ("Picked 1 of 3"); O1: the bag's pieces count like picks.
  const required = (shop?.groups ?? []).reduce((sum, group) => sum + (group.requiredQuantity ?? 1), 0);
  const picked = (shop?.groups ?? []).reduce(
    (sum, group) => sum + Math.min(groupHave(group), group.requiredQuantity ?? 1),
    0,
  );

  return {
    status,
    shop,
    selections,
    preview,
    productsBySku,
    currency,
    adding,
    addFailed,
    choose,
    removeSelection,
    pickedCount,
    addSelected,
    groupFilled,
    groupHave,
    bagFilled,
    /** O1: the bag's pieces are changed in the bag, not here. */
    openBag: () => setCartOpen(true),
    isSelected,
    unfilled,
    activeId,
    required,
    picked,
    /** The tray's places, the same for every brand (O1). */
    trayPlaces: shop ? offerTrayPlaces(shop.groups, selections, activeId) : [],
    /** O1: bag pieces that count for the offer but can't be bought now ("Choose another piece"). */
    goneFromBag: (shop?.groups ?? []).flatMap((group) => (group.inBag?.lines ?? []).filter((line) => !line.inStock)),
    /** Every group filled and the API says the bundle can be added. */
    ready: unfilled.length === 0 && Boolean(preview?.readyToAdd) && !adding,
    /** A newer quote is on its way: figures are the last ones (shown with a sweep). */
    pending,
    // Nothing picked yet: the picks come to nothing, not a price still loading (Azure dev
    // 2026-12-23: "Initial price" and "Total" stayed grey placeholder bars until a first pick).
    subtotal: selections.length === 0 ? 0 : moneyNumber(shownPreview?.subtotalAmount),
    savings: moneyNumber(shownPreview?.savingsAmount),
    // QA-108: the box's total is the pieces less this offer's own saving; other offers are the bag's.
    total: selections.length === 0 ? 0 : offerTotal(shownPreview),
    savingRows: offerSavingRows(shownPreview, moneyNumber(shownPreview?.savingsAmount)),
  };
}
