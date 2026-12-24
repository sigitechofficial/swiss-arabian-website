"use client";

import { useCallback } from "react";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { amountPayableFrom, bundleLinesFirst, storeCreditAppliedFrom, visibleGiftCards } from "@/features/promotions";
import { setBundleLinePill } from "@/features/promotions/utils/setBundlePresentation";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useApplicablePromotions } from "@/features/promotions/hooks/useApplicablePromotions";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import { setQuantityOptimistic } from "../api/optimisticCart";
import { isRemoteLine, useRemoveBagLine } from "./useRemoveBagLine";
import { cartCurrency } from "../utils/cartCurrency";

export { isRemoteLine } from "./useRemoveBagLine";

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
  const loyaltyAppliedPoints = useCartStore((s) => s.loyaltyRedemption?.appliedPoints);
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
  const payable = quotePending
    ? null
    : amountPayableFrom(promotions, [
        totals?.amountPayable != null ? String(totals.amountPayable) : null,
      ]);
  /**
   * The drawer's button shows what the order costs (owner, 2026-12-21). A gift card, points or store credit
   * applied at checkout pay part of it, and stay on the bag on every page: the amount left to pay
   * then read "Checkout · 0.00" beside priced products, with nothing in the drawer saying why.
   * Those payments are shown at checkout; the drawer shows the order's total, as checkout's
   * "Total" row does. With no such payment it shows the amount payable, rounded as it is paid.
   */
  const paidByTender =
    visibleGiftCards(promotions).length > 0 ||
    (loyaltyAppliedPoints ?? 0) > 0 ||
    storeCreditAppliedFrom(promotions) > 0;
  const amountDue =
    payable != null && paidByTender && totals?.total != null && Number.isFinite(totals.total)
      ? totals.total
      : payable;

  const setLineQuantity = useCallback(
    (line: CartLine, quantity: number) => {
      if (isRemoteLine(line)) setQuantityOptimistic(line.variantId, quantity);
      else updateLocalQuantity(line.variantId, quantity);
    },
    [updateLocalQuantity],
  );

  const removeLine = useRemoveBagLine();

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
    /** What the bag's button and total show: the amount payable, or the order's total when a gift card or points pay part of it. */
    amountDue,
    setLineQuantity,
    removeLine,
  };
}
