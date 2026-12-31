"use client";

import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { moneySummaryRows, offersCoverDiscount, payableDiffers } from "@/features/promotions/utils/moneySummaryRows";
import { toSapilSummaryRows } from "../../components/checkout/summaryRows";
import { taxSummary } from "@/features/cart/utils/taxSummary";
import { TabbyPromoSnippet } from "@/features/payments/tabby/TabbyPromoSnippet";
import { useBagPage } from "@/features/cart/hooks/useBagPage";
import { cartErrorMessage } from "@/features/cart/constants/validationMessages";
import { useCouponForm } from "@/features/promotions/hooks/useCouponForm";
import { useGiftAwards } from "@/features/promotions/hooks/useGiftAwards";
import { BagLine, Breadcrumbs, Button, Wrap } from "../../ui";
import { buttonClass } from "../../ui/Button";
import { cx } from "../../ui/shared";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { toBagGiftData, toBagLineData, toFreeDelivery } from "../../components/bag/bagData";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useCartStore } from "@/stores/useCartStore";
import { BagLineNotices } from "@/features/cart/components/BagLineNotices";
import { SAPIL_BAG_NOTICES } from "../../components/bag/bagNotices";
import { SapilFreeDeliveryCard } from "../../components/bag/SapilBagDrawerView";
import { useFreeShippingBar } from "@/features/promotions/hooks/useFreeShippingBar";
import { useMarketDelivery } from "@/features/markets/hooks/useMarketDelivery";
import { SapilPromoProgress } from "../../components/bag/SapilPromoProgress";
import { SapilAppliedOffers } from "../../components/bag/SapilAppliedOffers";
import { EndedOffersNote } from "@/features/promotions/components/EndedOffersNote";
import { SapilEmptyBagPicks, SapilQuickAdd } from "../../components/bag/SapilBagPicks";
import { SapilPaymentConfirming } from "../../components/bag/SapilPaymentConfirming";
import { SapilPromoCodes } from "../../components/checkout/SapilPromoCodes";
import { OrderSummary, type SummaryTotalRow } from "../../components/checkout/CheckoutParts";
import { EmptyStatePanel, HelpLinksPanel, type HelpLink } from "../../components/account/AccountChrome";
import { CircleHelp, MessageCircle, ShoppingBag, Truck } from "lucide-react";
import { SapilPointsBox } from "../../components/checkout/SapilPointsBox";
import { loyaltyLineFromQuote } from "@/features/loyalty/hooks/useLoyaltyRedemption";
import { SapilLink, richText, useSapilMoney, useSapilMoneyParts } from "../../components/commerce/shared";
import { BusyLabel, busyButtonProps, useLastKnown } from "@/components/ui/BusyContent";
import { useRef } from "react";
import { goodsCodes, listedDeliveryOfferSaving, listedOfferSaving } from "@/features/promotions/utils/appliedOffers";
import { SapilStickyCheckout } from "../../components/bag/SapilStickyCheckout";
import { SapilGiftRow } from "../../components/bag/SapilGiftRow";
import { SapilPageLoading } from "../../components/states/SapilPageLoading";
import { SapilBundlePill, SapilLineOfferTags, useSapilSavings } from "../../components/bag/SapilOfferTags";

/** Help beside an empty bag (the same panel as the account, tracking and contact pages). */
const BAG_HELP: HelpLink[] = [
  { href: "/track", label: "account.dashTrack", icon: Truck },
  { href: "/faq", label: "account.dashFaq", icon: CircleHelp },
  { href: "/pages/contact", label: "account.dashContact", icon: MessageCircle },
];

function BagHelpPanel() {
  return <HelpLinksPanel id="bag-help" links={BAG_HELP} />;
}

/** `/cart`: the drawer's lines on a page, with the checkout summary column (design-system page). */
export function SapilCartPage() {
  const t = useSapilCopy();
  const locale = useShopLocale();
  const money = useSapilMoney();
  const moneyParts = useSapilMoneyParts();
  const bag = useBagPage();
  // The last known amount stays (with a sweep) while the bag updates (QA-72).
  const payableKnown = useLastKnown(bag.amountPayable ?? bag.total);
  const coupon = useCouponForm();
  const shopCopy = useShopCopy();
  // Every item is held: the bag is not empty, but there is nothing to order.
  const noneOrderable = useCartStore((s) => s.lines.length === 0 && s.unavailableLines.length > 0);
  const { views } = useGiftAwards(null, bag.currency);
  // Free delivery as the server decided it (UAE-G449), and the market's standard method for the
  // Delivery row: the same as the drawer.
  const ship = useFreeShippingBar();
  const marketDelivery = useMarketDelivery();
  const savings = useSapilSavings(bag.promotions, bag.currency, money);
  const crumbs = [{ label: t("bag.pageCrumbHome"), href: "/" }, { label: t("bag.pageCrumbBag") }];
  // The summary's own Checkout button: the pinned phone bar shows only while it is out of view.
  const checkoutRef = useRef<HTMLDivElement>(null);

  if (!bag.mounted) {
    // The bag's own shape while it loads from the browser (QA-102): lines like BagLine, the summary.
    return <SapilPageLoading shape="bag" lines={bag.itemCount || undefined} fill />;
  }

  if (bag.isEmpty) {
    // In the account pages' layout: a sand band above the footer, the empty state and the
    // suggestions as panels, the other help beside them.
    return (
      <div className="flex-1 bg-sapil-sand border-b border-sapil-line-2">
        <Wrap className="w-full pt-[20px] pb-[64px] max-900:pb-[48px]">
          <Breadcrumbs label={t("content.breadcrumb")} items={crumbs} LinkComponent={SapilLink} />
          <p className="pt-[16px] pb-[20px] text-[11px] font-[500] uppercase tracking-[.18em] text-sapil-accent">{t("bag.pageCrumbBag")}</p>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(280px,340px)] items-start gap-[clamp(20px,3vw,32px)] max-900:grid-cols-[minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-[clamp(20px,3vw,28px)]">
              {noneOrderable ? <BagLineNotices look={SAPIL_BAG_NOTICES} /> : null}
              <EmptyStatePanel
                as="h1"
                icon={ShoppingBag}
                title={noneOrderable ? shopCopy("checkout.orderChanged.nothingOrderable") : t("bag.emptyTitle")}
                body={noneOrderable ? undefined : t("bag.emptyBody")}
                action={
                  <Button href="/products" LinkComponent={SapilLink}>
                    {t("bag.emptyCta")}
                  </Button>
                }
              />
              {/* Suggestions to start again, as on Swiss Arabian's empty bag. */}
              <SapilEmptyBagPicks surface="empty-cart" layout="panels" />
            </div>
            <BagHelpPanel />
          </div>
        </Wrap>
      </div>
    );
  }

  const lineData = toBagLineData({
    lines: bag.orderedLines,
    promotions: bag.promotions,
    bundlePill: bag.bundlePill,
    money,
    t,
  });
  const byKey = new Map(bag.orderedLines.map((line) => [line.cartItemId ?? line.variantId, line]));
  const gifts = toBagGiftData(views, money);

  const totals = bag.totals;
  const tax = totals
    ? taxSummary(
        { pricesIncludeTax: totals.taxIncluded, taxLabel: totals.taxLabel, taxLabels: totals.taxLabels },
        totals.tax,
        locale,
        t("account.odTax"),
      )
    : null;
  // The money rows: the one rule for both brands' bag, checkout and orders (UAE-G1079), in
  // Sapil's words. Amounts only from the server quote: none while the bag waits for one (UAE-G461).
  const points = loyaltyLineFromQuote(bag.loyaltyRedemption);
  const rows: SummaryTotalRow[] =
    bag.subtotal == null || bag.total == null
      ? []
      : toSapilSummaryRows(
          moneySummaryRows({
            subtotal: bag.subtotal,
            discount: bag.discount,
            couponCode: goodsCodes(bag.promotions),
            // The offers listed above the totals already say what they take off.
            offersListed: offersCoverDiscount(listedOfferSaving(bag.promotions), bag.discount),
            deliveryOffersListed: offersCoverDiscount(listedDeliveryOfferSaving(bag.promotions), bag.shipDiscount),
            // The bag's delivery: the server's estimate of the standard method (D109), with its
            // delivery discount; null = the market has no method the bag can price.
            shipping: bag.shipping,
            shippingEstimated: bag.shippingEstimated,
            shippingDiscount: bag.shipDiscount,
            tax: totals ? { amount: totals.tax, pricesIncludeTax: totals.taxIncluded === true, taxLabel: totals.taxLabel, taxLabels: totals.taxLabels } : null,
            total: bag.total,
            loyalty: points ? { points: points.points, amount: points.amount, currency: points.currency } : null,
            giftCards: bag.giftCards.map((card, index) => ({
              key: card.usageId ?? card.maskedCode ?? String(index),
              maskedCode: card.maskedCode ?? null,
              amount: Number(card.amount),
              currency: card.currencyCode ?? null,
            })),
            storeCredit: bag.storeCredit,
            payableRounding: bag.payableRounding,
            amountPayable: bag.amountPayable,
            totalSavings: savings?.amount ?? 0,
          }),
          {
            surface: "bag",
            t,
            money,
            currency: bag.currency,
            locale,
            savingsLabel: savings?.label,
            // The subtotal after the offers, the old one struck, as in the drawer (owner 2026-12-14).
            subtotalNet: totals?.merchandiseNet ?? null,
          },
        ).rows;
  const payable = payableKnown.value;
  const showPayable = payableDiffers(bag.total, bag.amountPayable);
  const freeDelivery = toFreeDelivery({
    empty: false,
    bag: ship.freeDelivery,
    start: marketDelivery.standardFreeOver,
    currency: ship.currency ?? marketDelivery.currency ?? bag.currency,
    money,
    basesDiffer: ship.basesDiffer,
  });
  const checkoutBusy = bag.syncing || bag.validating;
  return (
    <Wrap className="w-full pt-[32px] pb-[48px] max-900:pt-[20px] max-900:pb-[56px] min-h-[70vh]">
      <Breadcrumbs label={t("content.breadcrumb")} items={crumbs} LinkComponent={SapilLink} />
      <header className="flex items-end gap-[14px] mt-[18px] mb-[24px]">
        <h1 className="font-sapil-display font-[400] text-[clamp(24px,2.6vw,36px)] leading-[1]">{t("bag.title")}</h1>
        <span className="text-[14px] text-sapil-muted pb-[4px]">{t("bag.items", { count: bag.itemCount })}</span>
      </header>
      {/* Only while a payment for this bag is being confirmed (as on Swiss Arabian). */}
      <SapilPaymentConfirming className="mb-[20px]" />
      <BagLineNotices look={SAPIL_BAG_NOTICES} className="mb-[20px]" />
      {/* Free delivery: how far, or unlocked (the drawer's card; the bag page had none). */}
      {freeDelivery ? (
        <div className="mb-[20px] rounded-[20px] bg-sapil-white py-[14px] px-[20px] text-[14px] text-sapil-ink-2">
          <SapilFreeDeliveryCard freeDelivery={freeDelivery} />
        </div>
      ) : null}
      {/* The offer's progress and the picks that unlock the next reward, in a card of their own above
          the items (owner, 2026-12-11, as Swiss Arabian 7bcff60a); no card when both are empty. */}
      <section className="mb-[20px] rounded-[24px] bg-sapil-white px-[20px] py-[16px] empty:hidden max-900:rounded-[20px] max-900:px-[16px]">
        <SapilPromoProgress surface="cart" />
        <SapilQuickAdd surface="cart" className="mt-[12px] empty:hidden" />
      </section>
      <div className="grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-[56px] items-start max-900:grid-cols-[minmax(0,1fr)] max-900:gap-[20px]">
        <section aria-label={t("bag.title")} aria-live="polite" className="bg-sapil-white rounded-[24px] py-[6px] px-[24px] max-900:px-[16px] max-900:rounded-[20px]">
          {lineData.map((line) => (
            <BagLine
              key={line.key}
              name={line.name}
              href={line.href}
              imageSrc={line.imageSrc}
              detail={line.detail}
              tile={line.tile}
              quantity={line.quantity}
              max={line.max}
              disabled={line.unavailable}
              total={line.total}
              was={line.was}
              LinkComponent={SapilLink}
              onQuantityChange={(next) => {
                const source = byKey.get(line.key);
                if (!source) return;
                if (next < 1) bag.removeLine(source);
                else bag.setLineQuantity(source, next);
              }}
              onRemove={() => {
                const source = byKey.get(line.key);
                if (source) bag.removeLine(source);
              }}
              labels={{
                remove: t("bag.remove"),
                removeItem: t("bag.removeItem", { name: line.name }),
                was: t("bag.was"),
                stepper: {
                  group: t("bag.quantity", { name: line.name }),
                  decrease: t("bag.decrease", { name: line.name }),
                  increase: t("bag.increase", { name: line.name }),
                  remove: t("bag.removeItem", { name: line.name }),
                },
              }}
              extra={
                <>
                <span className="block mt-[6px]">
                  {/* One tag per offer per line (QA-132): the bundle's pill, the other offers' tags. */}
                  <SapilBundlePill pill={line.pill} />
                  <SapilLineOfferTags
                    snapshot={bag.promotions}
                    line={byKey.get(line.key)}
                    currency={bag.currency}
                  />
                </span>
                {line.stockNote || line.unavailable ? (
                  <span className="block mt-[6px] text-[12px] text-sapil-muted">
                    {line.unavailable ? <span className="block text-sapil-sale">{t("bag.unavailableNote")}</span> : null}
                    {line.stockNote ? <span className="block" role="status">{line.stockNote}</span> : null}
                  </span>
                ) : null}
                </>
              }
            />
          ))}
          {gifts.map((gift) => (
            <SapilGiftRow key={gift.key} gift={gift} />
          ))}
        </section>

        <OrderSummary
          open
          phoneFirst={false}
          lines={[]}
          // No "· Ends <date>" in the bag summary (owner, 2026-12-11); the offer page and drawer keep it.
          offers={<SapilAppliedOffers />}
          promo={{
            value: coupon.value,
            onChange: coupon.setCode,
            onSubmit: (event) => void coupon.onApply(event),
            disabled: coupon.busy || !coupon.cartId,
            busy: coupon.busy,
            submitLabel: coupon.applying ? t("checkout.promoApplying") : t("checkout.promoApply"),
            codes: <SapilPromoCodes coupon={coupon} />,
            message: coupon.signIn
              ? {
                  tone: "info",
                  content: (
                    <>
                      {richText(t("checkout.promoSignInToUse"), { code: <b>{coupon.signIn.code}</b> })}{" "}
                      <SapilLink href={coupon.signIn.href} className={cx(buttonClass("link"), "!text-[13px]")}>
                        {t("checkout.promoSignInLink")}
                      </SapilLink>
                    </>
                  ),
                }
              : coupon.fieldError
                ? { tone: "bad", content: coupon.fieldError }
                : coupon.replacedNote
                  ? { tone: "info", content: coupon.replacedNote }
                  : null,
          }}
          rewards={bag.quotePending ? null : <SapilPointsBox />}
          rows={rows}
          grand={
            payable == null
              ? { label: t("bag.total"), currency: "", amount: "", busy: true }
              : {
                  label: showPayable ? t("checkout.toPay") : t("bag.total"),
                  ...moneyParts(payable, bag.currency),
                  busy: payableKnown.stale || checkoutBusy,
                }
          }
          vatNote={
            tax?.kind === "INCLUDED"
              ? t("checkout.taxIncluded", { amount: money(tax.amount, bag.currency), label: tax.name })
              : undefined
          }
          notes={
            <div className="mt-[14px] flex flex-col gap-[10px]">
              {/* Tabby's official snippet for the amount to pay (Tabby QA); only where checkout offers Tabby. */}
              {payable == null || !bag.currency ? null : <TabbyPromoSnippet amount={payable} currency={bag.currency} source="cart" />}
              <EndedOffersNote className="text-[13px] text-sapil-ink-2" />
              {bag.priceChanged ? (
                <p className="text-[13px] text-sapil-ink-2" role="status">
                  {t("bag.pagePriceChanged")}
                </p>
              ) : null}
              {bag.blockingErrors.length ? (
                <ul className="text-[13px] text-sapil-sale" role="alert">
                  {bag.blockingErrors.map((issue, index) => (
                    <li key={`${issue.type}-${issue.cartItemId ?? index}`}>{cartErrorMessage(issue.type, issue.message)}</li>
                  ))}
                </ul>
              ) : null}
              <div ref={checkoutRef}>
                <Button
                  onClick={() => void bag.goToCheckout()}
                  disabled={bag.checkoutDisabled}
                  {...busyButtonProps(checkoutBusy)}
                  className="relative w-full overflow-hidden !h-[48px] !rounded-[16px] !text-[15px] aria-busy:!opacity-100 aria-busy:cursor-progress"
                >
                  <BusyLabel fill busy={checkoutBusy} status={bag.syncing ? t("bag.updatingBag") : t("bag.pageChecking")}>
                    {t("bag.pageCheckout")}
                  </BusyLabel>
                </Button>
              </div>
              <SapilLink href="/products" className={cx(buttonClass("link"), "self-center !text-[14px]")}>
                {t("bag.continueShopping")}
              </SapilLink>
              {/* No return-terms line on the bag (owner 2026-12-14, as in the drawer since QA-59). */}
            </div>
          }
          // No "Secure checkout" line (owner, 2026-12-11).
          trust={[]}
          LinkComponent={SapilLink}
        />
      </div>
      <SapilStickyCheckout
        total={payable == null ? null : money(payable, bag.currency)}
        label={t("bag.pageCheckout")}
        disabled={bag.checkoutDisabled}
        busy={payableKnown.stale || checkoutBusy}
        busyStatus={bag.syncing ? t("bag.updatingBag") : t("bag.pageChecking")}
        onCheckout={() => void bag.goToCheckout()}
        summaryButtonRef={checkoutRef}
      />
    </Wrap>
  );
}
