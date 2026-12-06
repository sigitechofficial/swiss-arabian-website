"use client";

import { TabbyPromoSnippet } from "@/features/payments/tabby/TabbyPromoSnippet";
import { useCallback } from "react";
import { useBag } from "@/features/cart/hooks/useBag";
import { useMarketDelivery } from "@/features/markets/hooks/useMarketDelivery";
import { useFreeShippingBar } from "@/features/promotions";
import { useApplicablePromotions } from "@/features/promotions/hooks/useApplicablePromotions";
import { useGiftAwards } from "@/features/promotions/hooks/useGiftAwards";
import { useHydrated } from "@/hooks/useHydrated";
import { useLoyaltyRedemption } from "@/features/loyalty/hooks/useLoyaltyRedemption";
import { formatPoints } from "@/features/loyalty/types/loyalty";
import { brandFeatureEnabled } from "@/lib/brand/features";
import { useUiStore } from "@/stores/useUiStore";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink, useSapilMoney } from "../commerce/shared";
import { toBagGiftData, toBagLineData, toFreeDelivery } from "./bagData";
import { SapilBagDrawerView } from "./SapilBagDrawerView";
import { SapilPromoProgress } from "./SapilPromoProgress";
import { SapilAppliedOffers } from "./SapilAppliedOffers";
import { SapilEmptyBagPicks, SapilQuickAdd } from "./SapilBagPicks";
import { ReturnTermsNote } from "@/features/afterSales/components/ReturnTermsNote";
import { SapilPaymentConfirming } from "./SapilPaymentConfirming";

/**
 * Sapil's bag drawer (v9 `.drawer`). Rendered once by the Sapil shell; opens
 * when the cart store's `cartOpen` is set (add to bag, header bag button).
 * Lines, totals, free-delivery progress, promotions and gifts all come from
 * the cart and promotions APIs through the shared hooks.
 */
export function SapilBagDrawer() {
  const t = useSapilCopy();
  const money = useSapilMoney();
  const hydrated = useHydrated();
  const open = useUiStore((s) => s.cartOpen);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const close = useCallback(() => setCartOpen(false), [setCartOpen]);
  const bag = useBag();
  const ship = useFreeShippingBar();
  const progress = useApplicablePromotions().data?.progress;
  const { views: giftViews } = useGiftAwards(null, bag.currency);
  const points = useLoyaltyRedemption();

  // The points editor lives on the bag page; the drawer says what is used, or links there.
  const pointsQuote = !brandFeatureEnabled("loyalty") || points.hidden ? null : points.quote;
  const pointsNote = !pointsQuote ? undefined : pointsQuote.appliedPoints > 0 ? (
    <>
      {t("bag.pointsUsing", { points: formatPoints(pointsQuote.appliedPoints) })}
      {pointsQuote.appliedAmount > 0 ? ` (−${money(pointsQuote.appliedAmount, pointsQuote.currencyCode || bag.currency)})` : ""}
      {" · "}
      <SapilLink href="/cart" onClick={close} className="underline underline-offset-[3px]">
        {t("bag.pointsChange")}
      </SapilLink>
    </>
  ) : pointsQuote.enabled && pointsQuote.eligible ? (
    <SapilLink href="/cart" onClick={close} className="underline underline-offset-[3px]">
      {t("bag.pointsUse", { points: formatPoints(pointsQuote.availablePoints) })}
    </SapilLink>
  ) : undefined;

  // The bag lives in browser storage: the first render matches the server (empty).
  const lines = hydrated ? bag.orderedLines : [];
  const lineData = toBagLineData({ lines, promotions: bag.promotions, bundleLabel: bag.bundleLabel, money, t });
  const byKey = new Map(lines.map((line) => [line.cartItemId ?? line.variantId, line]));

  const discount = bag.totals?.discount ?? 0;
  const shipping = bag.totals?.shipping ?? 0;
  // Null while the bag waits for a server quote (UAE-G461): the drawer says "updating" then.
  const subtotalNet = bag.subtotal == null ? null : Math.max(0, bag.subtotal - discount);
  // Free delivery is the bag quote's own decision (UAE-G449); the market's standard method line
  // only invites an empty bag. Delivery reads "Free" only for a free-delivery offer: a method's
  // own threshold leaves the other methods charging, so the fee is settled at checkout.
  const market = useMarketDelivery();
  const deliveryFree = ship.unlocked && ship.freeDelivery.source === "PROMOTION";

  return (
    <SapilBagDrawerView
      open={open}
      onClose={close}
      count={hydrated ? bag.itemCount : 0}
      freeDelivery={toFreeDelivery({
        empty: lines.length === 0,
        bag: ship.freeDelivery,
        start: market.standardFreeOver,
        currency: ship.currency ?? market.currency ?? bag.currency,
        money,
      })}
      lines={lineData}
      gifts={lines.length ? toBagGiftData(giftViews, money) : []}
      onQuantityChange={(key, quantity) => {
        const line = byKey.get(key);
        if (line) bag.setLineQuantity(line, quantity);
      }}
      onRemove={(key) => {
        const line = byKey.get(key);
        if (line) bag.removeLine(line);
      }}
      subtotal={subtotalNet == null ? t("bag.updating") : money(subtotalNet, bag.currency)}
      subtotalWas={bag.subtotal != null && discount > 0 ? money(bag.subtotal, bag.currency) : undefined}
      delivery={
        deliveryFree
          ? t("bag.deliveryFree")
          : shipping > 0
            ? money(shipping, bag.currency)
            : t("bag.deliveryAtCheckout")
      }
      total={
        bag.allUnavailable
          ? t("bag.unavailable")
          : bag.amountDue == null
            ? t("bag.updating")
            : money(bag.amountDue, bag.currency)
      }
      promoNote={progress ? <SapilPromoProgress surface="drawer" /> : undefined}
      // As on Swiss Arabian: picks that unlock the next reward, offers applied,
      // suggestions in an empty bag, and the return terms line.
      afterLines={<SapilQuickAdd surface="drawer" holdPosition />}
      applied={<SapilAppliedOffers showEnds />}
      emptyExtra={<SapilEmptyBagPicks surface="empty-drawer" active={open} />}
      termsNote={
        <ReturnTermsNote
          className="text-[12px] leading-[1.5] text-sapil-muted text-center mt-[10px]"
          linkClassName="font-[600] text-sapil-accent underline underline-offset-[3px]"
        />
      }
      pointsNote={pointsNote}
      notice={<SapilPaymentConfirming className="mt-[14px]" />}
      payLater={
        bag.quotePending || bag.allUnavailable || bag.amountDue == null || !bag.currency ? undefined : (
          <TabbyPromoSnippet amount={bag.amountDue} currency={bag.currency} source="cart" />
        )
      }
      checkoutHref="/checkout"
      checkoutBlocked={bag.checkoutBlocked}
      syncing={bag.syncing}
      shopHref="/products"
      LinkComponent={SapilLink}
    />
  );
}
