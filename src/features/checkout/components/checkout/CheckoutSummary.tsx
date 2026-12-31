"use client";

import { lineNameBlock } from "@/styles/cartChrome";
import { titleWords } from "@/lib/i18n/wordCase";
import { useGiftAwards, useSavingsTotal } from "@/features/promotions/hooks/useGiftAwards";
import { GiftGoal } from "@/features/promotions/components/GiftGoal";
import { deliverySaving, offersCoverDiscount } from "@/features/promotions/utils/moneySummaryRows";
import { useRef } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useStickyFit } from "@/hooks/useStickyFit";
import { StaffDiscountSummary } from "@/features/employeeBenefits/components/StaffDiscountSummary";
import { readEmployeeCheckout, staffDiscountPaymentBlocked } from "@/features/employeeBenefits/types/employeeCheckout";
import { EarnPreviewNote } from "@/features/loyalty/components/EarnPreviewNote";
import { LoyaltyCheckoutReservation } from "@/features/loyalty/components/LoyaltyCheckoutReservation";
import { loyaltyLineFromQuote } from "@/features/loyalty/hooks/useLoyaltyRedemption";
import { readLoyaltyRedemption, type LoyaltyEarnPreviewView } from "@/features/loyalty/types/loyalty";
import {
  AppliedCampaigns,
  CouponForm,
  GiftCardForm,
  GiftWithPurchase,
  MoneySummary,
  PromoLinePrice,
  bundleLinesFirst,
  visibleGiftCards,
  type PromotionSnapshotV1,
} from "@/features/promotions";
import { distinctSize } from "@/features/cart/utils/distinctSize";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import { BundleLinePill } from "@/features/promotions/components/BundleLinePill";
import { setBundleLinePill } from "@/features/promotions/utils/setBundlePresentation";
import { useShopHasOwnText, useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import {
  checkoutLines,
  checkoutLinesFrame,
  checkoutNote,
  checkoutSummary,
  checkoutSummaryNote,
  checkoutSummaryCodesClosed,
  checkoutSummaryFold,
  checkoutSummaryShown,
  checkoutTotals,
  coline,
  colineBody,
  colineMedia,
  colineMeta,
  colineName,
  colinePrice,
  colineTop,
} from "@/styles/checkoutChrome";
import type { CheckoutSessionResponse } from "../../types/checkout";
import { BusyRows } from "@/components/ui/BusyContent";
import { ScrollMoreList } from "@/components/ui/ScrollMoreList";
import { listedCouponSaving, listedDeliveryOfferSaving, listedOfferSaving } from "@/features/promotions/utils/appliedOffers";
import { LineOfferTags, linesSaving } from "@/features/promotions/components/LineOfferTags";
import { SizedImage } from "@/components/ui/SizedImage";

type CheckoutSummaryProps = {
  open: boolean;
  orderableLines: CartLine[];
  leftOutCount: number;
  /** The total is being brought up to date after a bag change: busy, and said once. */
  updating?: boolean;
  /** Null until the checkout session's quote arrives: the amounts read "Updating…" then. */
  subtotal: number | null;
  promoSnapshot: PromotionSnapshotV1 | null;
  currency: string | null;
  session: CheckoutSessionResponse | null | undefined;
  onCheckoutSession: (session: CheckoutSessionResponse) => void | Promise<void>;
  discount: number;
  /** `null`: delivery is not priced yet. */
  shippingFee: number | null;
  deliveryUnavailable?: boolean;
  shipDiscount: number;
  tax: number;
  total: number | null;
  amountPayable: number | null;
  /** Server payable rounding (≤ 0), shown before the amount due. */
  payableRounding?: number | null;
  giftCards: ReturnType<typeof visibleGiftCards>;
  /** What store credit pays of this order. */
  storeCredit?: number;
  warnings: string[];
  earnPreview?: LoyaltyEarnPreviewView | null;
};

export function CheckoutSummary({
  open,
  orderableLines,
  leftOutCount,
  updating = false,
  subtotal,
  promoSnapshot,
  currency,
  session,
  onCheckoutSession,
  discount,
  shippingFee,
  deliveryUnavailable,
  shipDiscount,
  tax,
  total,
  amountPayable,
  payableRounding = null,
  giftCards,
  storeCredit = 0,
  warnings,
  earnPreview,
}: CheckoutSummaryProps) {
  const t = useShopCopy();
  const hasOwn = useShopHasOwnText();
  // A gift still to choose, asked for outside the part that folds on phones (2026-12-20: inside it, a
  // phone shopper could pay without ever seeing it).
  const giftToChoose = useGiftAwards(promoSnapshot ?? null, currency).views.find((view) => view.kind === "choose");
  const locale = useShopLocale();
  const cartPromotions = useCartStore((state) => state.promotions);
  const cartLoyalty = useCartStore((state) => state.loyaltyRedemption);
  const cartEmployeeCheckout = useCartStore((state) => state.employeeCheckout);
  const employeeCheckout = session
    ? readEmployeeCheckout(session.staffPurchase ?? session.employeeCheckout)
    : cartEmployeeCheckout;
  const loyaltyQuote =
    readLoyaltyRedemption(promoSnapshot, session?.promotionSnapshot, session?.promotions) ??
    cartLoyalty;

  const summaryRef = useRef<HTMLElement | null>(null);
  const stickyTop = useStickyFit(summaryRef);
  // Total savings: the line offers plus each free gift's value (owner: "Count the gift").
  // and what free delivery saves on the chosen method.
  const listFee = Number(session?.selectedDeliveryMethod?.listFee ?? "");
  const deliveryListFee = Number.isFinite(listFee) && listFee > 0 ? listFee : null;
  const savingsTotal = useSavingsTotal(
    promoSnapshot,
    currency ?? null,
    linesSaving(promoSnapshot),
    deliverySaving(deliveryListFee, shippingFee, shipDiscount),
  );

  return (
    <aside
      ref={summaryRef}
      className={`${checkoutSummary} ${checkoutSummaryShown}`}
      // Sticks at the top when it fits the window, else by its bottom so the total stays in view.
      style={stickyTop != null ? { top: stickyTop } : undefined}
      id="checkout-summary"
      aria-label={t("orders.summary")}
    >
      {/* Phones, summary closed: the items and totals fold; the code fields stay (user, 2026-12-15). */}
      <div className={open ? undefined : checkoutSummaryFold} data-summary-fold={open ? undefined : ""}>
      <h2>{t("subs.checkout.yourOrder")}</h2>
      <ScrollMoreList
        label={t("checkout.summary.itemsRegion")}
        moreLabel={t("checkout.summary.moreItems")}
        // About three lines on desktop, more scroll inside: the card itself is never capped (useStickyFit).
        frameClassName={`${checkoutLinesFrame} min-[861px]:max-h-[22rem]`}
        minHeight={144}
      >
      <div className={checkoutLines} id="checkout-lines">
        {bundleLinesFirst(orderableLines, cartPromotions, promoSnapshot).map((line) => {
          const thumb = line.imageUrl;
          // The bag's own bundle pill, as on the bag page, drawer, chat and order pages (user, 2026-12-15).
          const bundle =
            setBundleLinePill(cartPromotions, line, null, locale) ?? setBundleLinePill(promoSnapshot, line, null, locale);
          return (
            <article className={coline} key={line.cartItemId ?? line.variantId}>
              <div className={colineMedia}>
                {thumb ? (
                  <SizedImage
                    width={76}
                    src={thumb}
                    alt=""
                    onError={(event) => {
                      event.currentTarget.style.visibility = "hidden";
                    }}
                  />
                ) : null}
                <b>{line.quantity}</b>
              </div>
              <div className={colineBody}>
                <div className={colineTop}>
                  <div className={lineNameBlock}>
                    <h3 className={colineName}>{titleWords(line.title)}</h3>
                    {distinctSize(line.title, line.sizeLabel) ? (
                      <p className={colineMeta}><bdi>{distinctSize(line.title, line.sizeLabel)}</bdi></p>
                    ) : null}
                  </div>
                  <PromoLinePrice
                    className={colinePrice}
                    snapshot={promoSnapshot}
                    fallbackSnapshot={cartPromotions}
                    line={line}
                  />
                </div>
                <LineOfferTags amounts="never" snapshot={promoSnapshot} line={line} currency={currency} />
                <BundleLinePill pill={bundle} className="mt-1" />
              </div>
            </article>
          );
        })}
        {/* A gift still to choose is asked for in its own row below (one prompt, as in the bag). */}
        <GiftWithPurchase snapshot={promoSnapshot} currency={currency} selectable={false} chooser={false} />
      </div>
      </ScrollMoreList>
      {leftOutCount > 0 ? (
        <p className={`${checkoutNote} ${checkoutSummaryNote}`}>
          {t("checkout.summary.leftOut", { count: leftOutCount })}
        </p>
      ) : null}
      <StaffDiscountSummary
        checkout={employeeCheckout}
        currency={currency}
        surface="checkout"
        itemNames={Object.fromEntries(
          orderableLines.flatMap((line) => (line.cartItemId ? [[line.cartItemId, line.title]] : [])),
        )}
      />
      </div>
      {/* The offers' progress steps stay in the bag (owner, 2026-12-25): here the line tags, the offer
          rows and the total savings already say what was earned. Only a gift to choose is still asked for. */}
      {/* Open from the start (owner, 2026-12-11), and never folded with the summary on phones; with
          the totals folded, the last field drops its divider (nothing follows it). */}
      {giftToChoose ? (
        <div className="mb-4" data-gift-goal="" data-summary-gift="">
          <GiftGoal names={[]} choose={giftToChoose.open} t={t} hasOwn={hasOwn} />
        </div>
      ) : null}
      <div className={open ? undefined : checkoutSummaryCodesClosed}>
      <CouponForm />
      <LoyaltyCheckoutReservation quoteOverride={loyaltyQuote} />
      <GiftCardForm
        snapshot={promoSnapshot}
        extraGiftCards={session?.giftCards}
        checkoutSessionId={session?.checkoutSessionId}
        onCheckoutSession={onCheckoutSession}
      />
      {staffDiscountPaymentBlocked(employeeCheckout) ? (
        <p className={`${checkoutNote} ${checkoutSummaryNote}`} role="status">
          {t("checkout.summary.staffBlocked")}
        </p>
      ) : null}
      </div>
      <div className={open ? undefined : checkoutSummaryFold} data-summary-fold={open ? undefined : ""}>
      {subtotal == null || total == null ? (
        <BusyRows className={checkoutTotals} rows={4} status={t("cart.drawer.updating")} />
      ) : (
      <>
      <AppliedCampaigns snapshot={promoSnapshot} hideGifts compact busy={updating} />
      <p className="sr-only" role="status">
        {updating ? t("checkout.summary.updatingTotal") : ""}
      </p>
      {/* While a bag change is worked out the figures keep their colour under the moving sweep,
          not faded: they read as "recalculating", not as disabled. */}
      <div aria-busy={updating || undefined}>
      <MoneySummary
        busy={updating}
        // The offer rows and the code's line above already show the discount when they add up to all of it.
        offersListed={offersCoverDiscount(listedOfferSaving(promoSnapshot) + listedCouponSaving(promoSnapshot), discount ?? 0)}
        deliveryOffersListed={offersCoverDiscount(
          listedDeliveryOfferSaving(promoSnapshot) + listedCouponSaving(promoSnapshot, "delivery"),
          shipDiscount ?? 0,
        )}
        className={checkoutTotals}
        surface="checkout"
        currency={currency}
        subtotal={subtotal}
        discount={discount}
        shipping={shippingFee}
        shippingUnavailable={deliveryUnavailable}
        shippingDiscount={shipDiscount}
        deliveryListFee={deliveryListFee}
        tax={tax}
        taxLabel={session?.context?.taxDisplay?.taxLabel}
        taxLabels={session?.context?.taxDisplay?.taxLabels}
        taxIncluded={session?.context?.taxDisplay?.pricesIncludeTax === true}
        total={total}
        amountPayable={amountPayable}
        payableRounding={payableRounding}
        loyalty={loyaltyLineFromQuote(loyaltyQuote)}
        giftCards={giftCards}
        storeCredit={storeCredit}
        totalSavings={savingsTotal ?? 0}
      />
      </div>
      </>
      )}
      {earnPreview ? <EarnPreviewNote preview={earnPreview} variant="block" /> : null}
      {warnings.map((warning) => (
        <p className={`${checkoutNote} ${checkoutSummaryNote}`} key={warning} role="status">
          {warning}
        </p>
      ))}
      </div>
    </aside>
  );
}
