"use client";

import { useCallback } from "react";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { amountPayableFrom, bundleLinesFirst } from "@/features/promotions";
import { setBundleLinePill } from "@/features/promotions/utils/setBundlePresentation";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useApplicablePromotions } from "@/features/promotions/hooks/useApplicablePromotions";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import { removeItemOptimistic, setQuantityOptimistic } from "../api/optimisticCart";
import { cartCurrency } from "../utils/cartCurrency";

/** Whether a line is backed by the server cart (edits sync to the API). */
export function isRemoteLine(line: Pick<CartLine, "remote" | "cartItemId">): boolean {
  return Boolean(line.remote || line.cartItemId);
}

/**
 * The bag as the drawer shows it: lines (bundle sets first), counts, the
 * amount due from the server quote, and the line actions. Shared by every
 * brand's bag drawer; all numbers come from the cart API and promotions.
 */
export function useBag() {
  const lines = useCartStore((s) => s.lines);
  const totals = useCartStore((s) => s.totals);
  const syncing = useCartStore((s) => s.syncing);
  const validation = useCartStore((s) => s.validation);
  const subtotal = useCartStore((s) => s.subtotal());
  const itemCount = useCartStore((s) => s.itemCount());
  const promotions = useCartStore((s) => s.promotions);
  const cartId = useCartStore((s) => s.cartId);
  const updateLocalQuantity = useCartStore((s) => s.updateQuantity);
  const removeLocalLine = useCartStore((s) => s.removeLine);
  const offers = useApplicablePromotions().data?.offers ?? [];

  // No server quote for these lines yet (a sync in flight, a reload, or a sync that failed): the
  // bag shows "updating", never an amount summed from stored line prices (UAE-G461).
  const quotePending = lines.length > 0 && totals == null;
  const marketCurrency = useSelectedCatalogMarket()?.currencyCode;
  const currency = cartCurrency({
    totalsCurrency: totals?.currency,
    lines,
    marketCurrency,
  });
  // Checkout reads the server cart, so hold it while a background sync is
  // still writing the latest bag changes, or while a line can't be sold.
  const checkoutBlocked =
    syncing || validation?.isValid === false || lines.some((line) => line.isSellable === false);
  const allUnavailable = lines.length > 0 && lines.every((line) => line.isSellable === false);
  const amountDue = quotePending
    ? null
    : amountPayableFrom(promotions, [
        totals?.amountPayable != null ? String(totals.amountPayable) : null,
      ]);

  const setLineQuantity = useCallback(
    (line: CartLine, quantity: number) => {
      if (isRemoteLine(line)) setQuantityOptimistic(line.variantId, quantity);
      else updateLocalQuantity(line.variantId, quantity);
    },
    [updateLocalQuantity],
  );

  const removeLine = useCallback(
    (line: CartLine) => {
      if (isRemoteLine(line)) removeItemOptimistic(line.variantId);
      else removeLocalLine(line.variantId);
    },
    [removeLocalLine],
  );

  const orderedLines = lines.length ? bundleLinesFirst(lines, promotions) : [];
  const locale = useShopLocale();
  const linesLanguage = useCartStore((state) => state.linesLanguage);
  /**
   * QA-115: the kept bag's names are in the page's language. After a language switch they are not
   * until the bag answer for this language lands; until then the lines show as loading, never in the
   * other language.
   */
  const linesInPageLanguage =
    !linesLanguage || linesLanguage === locale.trim().toLowerCase().split("-")[0];
  /** QA-122: the line's one bundle pill, in the page language. */
  const bundlePill = (line: CartLine) => setBundleLinePill(promotions, line, offers, locale);
  /**
   * The pill only once the line's bundle is complete (owner, 2026-12-17). What is still missing is
   * said once, by the bag's bundle goal above the lines: on the line it repeated it, and could name
   * another group than the goal did. As checkout does.
   */
  const completedBundlePill = (line: CartLine) => setBundleLinePill(promotions, line, null, locale);

  return {
    cartId,
    lines,
    orderedLines,
    completedBundlePill,
    bundlePill,
    linesInPageLanguage,
    totals,
    promotions,
    offers,
    subtotal,
    itemCount,
    syncing,
    quotePending,
    currency,
    checkoutBlocked,
    allUnavailable,
    amountDue,
    setLineQuantity,
    removeLine,
  };
}
