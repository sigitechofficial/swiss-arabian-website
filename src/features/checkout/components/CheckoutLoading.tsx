"use client";

import { SkeletonBagLine, SkeletonBlock, SkeletonField, SkeletonLine } from "@/components/ui/Skeleton";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { checkoutForm, checkoutLayout, checkoutSummary } from "@/styles/checkoutChrome";
import { surfaceCard, surfaceCardPad } from "@/styles/shopChrome";

/**
 * Checkout until the browser's bag is read: the form and the order in their places (owner,
 * 2026-12-17: the page was empty under its title). Phones show the order's closed bar, as the page does.
 */
export function CheckoutLoading() {
  const t = useShopCopy();
  return (
    <div className={checkoutLayout} role="status" aria-busy="true" data-testid="checkout-loading">
      <span className="sr-only">{t("loadingLabel.page")}</span>
      <div className={`${surfaceCard} order-1 mb-5 p-5 min-[861px]:hidden`}>
        <SkeletonLine className="w-1/2" />
      </div>
      <div className={checkoutForm}>
        <div className={`${surfaceCard} flex flex-col gap-5 ${surfaceCardPad}`}>
          <SkeletonLine className="h-5 w-28" />
          <SkeletonField />
          <SkeletonField />
          <SkeletonField />
          <div className="grid grid-cols-2 gap-4">
            <SkeletonField />
            <SkeletonField />
          </div>
        </div>
        <div className={`${surfaceCard} flex flex-col gap-4 ${surfaceCardPad}`}>
          <SkeletonLine className="h-5 w-36" />
          <SkeletonBlock className="h-14 w-full" />
        </div>
      </div>
      <div className={checkoutSummary}>
        <SkeletonLine className="mb-3 h-5 w-32" />
        <SkeletonBagLine />
        <SkeletonBagLine />
        <div className="mt-3 flex flex-col gap-3">
          <SkeletonLine />
          <SkeletonLine />
          <SkeletonLine className="w-2/3" />
        </div>
      </div>
    </div>
  );
}
