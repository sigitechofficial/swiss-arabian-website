"use client";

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
import { BusyAmount } from "@/components/ui/BusyContent";
import { SapilLineOfferTags, useSapilSavings } from "./SapilOfferTags";
import { toBagGiftData, toBagLineData, toFreeDelivery, deliveryRowValue } from "./bagData";
import { SapilBagDrawerView } from "./SapilBagDrawerView";
import { SapilPromoProgress } from "./SapilPromoProgress";
import { SapilAppliedOffers } from "./SapilAppliedOffers";
import { SapilEmptyBagPicks, SapilQuickAdd } from "./SapilBagPicks";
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
  const byKey = new Map(lines.map((line) => [line.cartItemId ?? line.variantId, line]));
  const lineData = toBagLineData({ lines, promotions: bag.promotions, bundlePill: bag.bundlePill, money, t }).map((line) => ({
    ...line,
    offerTags: (
      <SapilLineOfferTags
        snapshot={bag.promotions}
        line={byKey.get(line.key)}
        currency={bag.currency}
      />
    ),
  }));
  const savings = useSapilSavings(bag.promotions, bag.currency, money);

  const discount = bag.totals?.discount ?? 0;
  const shipping = bag.totals?.shipping ?? 0;
  // Null while the bag waits for a server quote (UAE-G461): the drawer says "updating" then.
  const subtotalNet = bag.subtotal == null ? null : Math.max(0, bag.subtotal - discount);
  // Free delivery is the bag quote's own decision (UAE-G449); the market's standard method line
  // invites an empty bag. The Delivery row: see deliveryRowValue (the standard method's fee or Free).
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
        basesDiffer: ship.basesDiffer,
      })}
      lines={lineData}
      savings={lines.length ? savings : null}
      gifts={lines.length ? toBagGiftData(giftViews, money) : []}
      onQuantityChange={(key, quantity) => {
        const line = byKey.get(key);
        if (line) bag.setLineQuantity(line, quantity);
      }}
      onRemove={(key) => {
        const line = byKey.get(key);
        if (line) bag.removeLine(line);
      }}
      // While the bag syncs the figures keep their last value with a sweep (QA-72), never "Updating…".
      subtotal={<BusyAmount amount={subtotalNet} currency={bag.currency} busy={bag.syncing} format={money} />}
      subtotalWas={bag.subtotal != null && discount > 0 ? money(bag.subtotal, bag.currency) : undefined}
      deliveryLabel={bag.totals?.shippingEstimated ? t("bag.deliveryStandard") : t("bag.delivery")}
      delivery={deliveryRowValue({
        // The server's standard delivery estimate (in the total) when there is one.
        quoted: bag.totals?.shippingEstimated ? shipping : shipping > 0 ? shipping : deliveryFree ? 0 : null,
        unlocked: ship.unlocked,
        standardFee: market.delivery?.standard?.fee,
        currency: bag.currency ?? market.currency,
        money,
        t,
      })}
      total={
        bag.allUnavailable
          ? t("bag.unavailable")
          : <BusyAmount amount={bag.amountDue} currency={bag.currency} busy={bag.syncing} format={money} />
      }
      promoNote={progress ? <SapilPromoProgress surface="drawer" /> : undefined}
      // As on Swiss Arabian: picks that unlock the next reward, offers applied,
      // suggestions in an empty bag.
      afterLines={<SapilQuickAdd surface="drawer" holdPosition />}
      // No "· Ends <date>" in the drawer either (owner, 2026-12-11): dates stay where an offer is advertised.
      applied={<SapilAppliedOffers />}
      emptyExtra={<SapilEmptyBagPicks surface="empty-drawer" active={open} />}
      pointsNote={pointsNote}
      notice={<SapilPaymentConfirming className="mt-[14px]" />}
      // No Tabby box and no returns note in the drawer (QA-56, QA-59): the bag page keeps them.
      checkoutHref="/checkout"
      checkoutBlocked={bag.checkoutBlocked}
      syncing={bag.syncing}
      shopHref="/products"
      LinkComponent={SapilLink}
    />
  );
}
