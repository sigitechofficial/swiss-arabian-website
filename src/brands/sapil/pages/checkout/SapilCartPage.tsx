"use client";

import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { taxSummary } from "@/features/cart/utils/taxSummary";
import { TabbyPromoSnippet } from "@/features/payments/tabby/TabbyPromoSnippet";
import { useBagPage } from "@/features/cart/hooks/useBagPage";
import { cartErrorMessage } from "@/features/cart/constants/validationMessages";
import { appliedCoupon } from "@/features/promotions";
import { useCouponForm } from "@/features/promotions/hooks/useCouponForm";
import { useGiftAwards } from "@/features/promotions/hooks/useGiftAwards";
import { BagLine, Breadcrumbs, Button, Wrap } from "../../ui";
import { buttonClass } from "../../ui/Button";
import { cx } from "../../ui/shared";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { deliveryRowValue, toBagGiftData, toBagLineData, toFreeDelivery } from "../../components/bag/bagData";
import { SapilFreeDeliveryCard } from "../../components/bag/SapilBagDrawerView";
import { useFreeShippingBar } from "@/features/promotions/hooks/useFreeShippingBar";
import { useMarketDelivery } from "@/features/markets/hooks/useMarketDelivery";
import { SapilPromoProgress } from "../../components/bag/SapilPromoProgress";
import { SapilAppliedOffers } from "../../components/bag/SapilAppliedOffers";
import { SapilEmptyBagPicks, SapilQuickAdd } from "../../components/bag/SapilBagPicks";
import { SapilPaymentConfirming } from "../../components/bag/SapilPaymentConfirming";
import { ReturnTermsNote } from "@/features/afterSales/components/ReturnTermsNote";
import { OrderSummary, type SummaryTotalRow } from "../../components/checkout/CheckoutParts";
import { EmptyStatePanel, HelpLinksPanel, type HelpLink } from "../../components/account/AccountChrome";
import { CircleHelp, MessageCircle, ShoppingBag, Truck } from "lucide-react";
import { SapilPointsBox } from "../../components/checkout/SapilPointsBox";
import { loyaltyLineFromQuote } from "@/features/loyalty/hooks/useLoyaltyRedemption";
import { SapilLink, SapilSkeleton, richText, useSapilMoney, useSapilMoneyParts } from "../../components/commerce/shared";
import { BusyLabel, busyButtonProps, useLastKnown } from "@/components/ui/BusyContent";
import { useRef } from "react";
import { listedOfferSaving } from "@/features/promotions/utils/appliedOffers";
import { SapilStickyCheckout } from "../../components/bag/SapilStickyCheckout";
import { SapilLineOfferTags, useSapilSavings } from "../../components/bag/SapilOfferTags";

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
    return (
      <Wrap className="w-full pt-[32px] pb-[88px] min-h-[70vh]" aria-busy="true">
        <SapilSkeleton className="h-[48px] w-[220px] mb-[24px]" />
        <div className="grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-[56px] max-900:grid-cols-[minmax(0,1fr)]">
          <SapilSkeleton className="h-[320px] !rounded-[24px]" />
          <SapilSkeleton className="h-[320px] !rounded-[28px] max-900:hidden" />
        </div>
      </Wrap>
    );
  }

  if (bag.isEmpty) {
    // In the account pages' layout: a sand band above the footer, the empty state and the
    // suggestions as panels, the other help beside them.
    return (
      <div className="flex-1 bg-sapil-sand border-b border-sapil-line-2">
        <Wrap className="w-full pt-[20px] pb-[64px] max-900:pb-[48px]">
          <Breadcrumbs label={t("content.breadcrumb")} items={crumbs} LinkComponent={SapilLink} />
          <p className="pt-[16px] pb-[20px] text-[11px] font-[600] uppercase tracking-[.18em] text-sapil-accent">{t("bag.pageCrumbBag")}</p>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(280px,340px)] items-start gap-[clamp(20px,3vw,32px)] max-900:grid-cols-[minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-[clamp(20px,3vw,28px)]">
              <EmptyStatePanel
                as="h1"
                icon={ShoppingBag}
                title={t("bag.emptyTitle")}
                body={t("bag.emptyBody")}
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
    bundleLabel: bag.bundleLabel,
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
  const rows: SummaryTotalRow[] = [];
  // Amounts only from the server quote: none while the bag waits for one (UAE-G461).
  if (bag.subtotal != null) {
    rows.push({ key: "sub", label: t("bag.subtotal"), value: money(bag.subtotal, bag.currency) });
    // The offers listed above the totals already say what they take off: the same amount again as
    // "Discount" read as a second saving (Swiss Arabian's MoneySummary rule). A coupon still has its row.
    const offersListed = Math.abs(listedOfferSaving(bag.promotions) - bag.discount) < 0.005;
    if (bag.discount > 0 && !offersListed) {
      rows.push({
        key: "disc",
        label: t("bag.discount"),
        sub: appliedCoupon(bag.promotions)?.code,
        value: `−${money(bag.discount, bag.currency)}`,
        tone: "save",
      });
    }
    rows.push({
      key: "ship",
      label: t("bag.delivery"),
      value: deliveryRowValue({
        quoted: bag.shipping,
        unlocked: ship.unlocked,
        standardFee: marketDelivery.delivery?.standard?.fee,
        currency: bag.currency ?? marketDelivery.currency,
        money,
        t,
      }),
    });
    if (tax?.kind === "ADDED") rows.push({ key: "tax", label: tax.name, value: money(tax.amount, bag.currency) });
    // "Total savings": the offers' share of every line, added up (QA-85).
    if (savings) rows.push({ key: "savings", label: savings.label, value: savings.value, tone: "save" });
  }
  const payable = payableKnown.value;
  const freeDelivery = toFreeDelivery({
    empty: false,
    bag: ship.freeDelivery,
    start: marketDelivery.standardFreeOver,
    currency: ship.currency ?? marketDelivery.currency ?? bag.currency,
    money,
  });
  const checkoutBusy = bag.syncing || bag.validating;
  // Points and gift cards are tenders: show the total, what they cover, then what is left to pay.
  const showPayable = bag.total != null && bag.amountPayable != null && bag.amountPayable !== bag.total;
  if (showPayable && bag.total != null) {
    rows.push({ key: "total", label: t("checkout.total"), value: money(bag.total, bag.currency) });
    const points = loyaltyLineFromQuote(bag.loyaltyRedemption);
    if (points && points.amount > 0) {
      rows.push({
        key: "points",
        label: t("checkout.rewardPoints", { points: points.points }),
        value: `−${money(points.amount, points.currency || bag.currency)}`,
        tone: "save",
      });
    }
    for (const card of bag.giftCards) {
      const amount = Number(card.amount);
      if (amount > 0) {
        rows.push({
          key: `gc-${card.usageId ?? card.maskedCode}`,
          label: t("checkout.giftCard", { code: card.maskedCode ?? "" }),
          value: `−${money(amount, card.currencyCode || bag.currency)}`,
          tone: "save",
        });
      }
    }
  }

  // The server rounded what is due down to the market's step (KWD 10.125 -> 10.120).
  if (showPayable && bag.payableRounding != null && bag.payableRounding < 0) {
    rows.push({ key: "rounding", label: t("checkout.rounding"), value: `−${money(Math.abs(bag.payableRounding), bag.currency)}` });
  }
  return (
    <Wrap className="w-full pt-[32px] pb-[88px] max-900:pt-[20px] max-900:pb-[56px] min-h-[70vh]">
      <Breadcrumbs label={t("content.breadcrumb")} items={crumbs} LinkComponent={SapilLink} />
      <header className="flex items-end gap-[14px] mt-[18px] mb-[24px]">
        <h1 className="font-sapil-display font-[400] text-[clamp(36px,4vw,52px)] leading-[1]">{t("bag.title")}</h1>
        <span className="text-[15px] text-sapil-muted pb-[4px]">{t("bag.items", { count: bag.itemCount })}</span>
      </header>
      {/* Only while a payment for this bag is being confirmed (as on Swiss Arabian). */}
      <SapilPaymentConfirming className="mb-[20px]" />
      {/* Free delivery: how far, or unlocked (the drawer's card; the bag page had none). */}
      {freeDelivery ? (
        <div className="mb-[20px] rounded-[20px] bg-sapil-white py-[14px] px-[20px] text-[14px] text-sapil-ink-2">
          <SapilFreeDeliveryCard freeDelivery={freeDelivery} />
        </div>
      ) : null}
      {/* Tiered offers: steps to the next reward, or what the bag saved (as on Swiss Arabian). */}
      <SapilPromoProgress surface="cart" className="mb-[20px]" />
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
                  <SapilLineOfferTags snapshot={bag.promotions} line={byKey.get(line.key)} currency={bag.currency} />
                </span>
                {line.tags?.length || line.stockNote || line.unavailable ? (
                  <span className="block mt-[6px] text-[12px] text-sapil-muted">
                    {line.tags?.map((tag) => tag.text).join(" · ")}
                    {line.unavailable ? <span className="block text-sapil-sale">{t("bag.unavailableNote")}</span> : null}
                    {line.stockNote ? <span className="block" role="status">{line.stockNote}</span> : null}
                  </span>
                ) : null}
                </>
              }
            />
          ))}
          {gifts.map((gift) =>
            gift.kind === "notice" ? (
              <p key={gift.key} className="py-[12px] text-[13px] text-sapil-ink-2" role="status">
                {gift.message}
              </p>
            ) : gift.kind === "choose" ? (
              <div key={gift.key} className="flex items-center justify-between gap-[12px] my-[12px] py-[12px] px-[14px] rounded-[14px] bg-sapil-p-mint">
                <b className="text-[14px] font-[600]">{t("bag.giftWaiting")}</b>
                <button type="button" onClick={gift.onChoose} className={cx(buttonClass("add"), "!h-[36px]")}>
                  {t("bag.giftChoose")}
                </button>
              </div>
            ) : (
              <div key={gift.key} className="py-[12px] border-b border-sapil-line last:border-b-0 text-[14px]">
                {gift.gifts.map((item) => (
                  <p key={item.key} className="flex justify-between gap-[12px]">
                    <span>
                      <span className="me-[6px] py-[1px] px-[8px] rounded-full bg-sapil-ok-soft text-sapil-ok text-[12px] font-[600]">
                        {t("bag.giftTag")}
                      </span>
                      {item.name} · {t("bag.giftQty", { count: item.quantity })}
                    </span>
                    <span className="font-[600]">{t("bag.giftFree")}</span>
                  </p>
                ))}
                {gift.onChange ? (
                  <button type="button" onClick={gift.onChange} className={cx(buttonClass("link"), "mt-[8px] !text-[13px]")}>
                    {t("bag.giftChange")}
                  </button>
                ) : null}
              </div>
            ),
          )}
          {/* Picks that unlock the next reward. */}
          <SapilQuickAdd surface="cart" className="pb-[14px]" />
        </section>

        <OrderSummary
          open
          phoneFirst={false}
          lines={[]}
          offers={<SapilAppliedOffers showEnds />}
          promo={{
            foldable: true,
            value: coupon.value,
            onChange: coupon.setCode,
            onSubmit: (event) => void coupon.onApply(event),
            disabled: coupon.busy || !coupon.cartId,
            busy: coupon.busy,
            submitLabel: coupon.applying
              ? t("checkout.promoApplying")
              : coupon.applied?.code
                ? t("checkout.promoReplace")
                : t("checkout.promoApply"),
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
              : coupon.applied?.code
                ? {
                    tone: "good",
                    content: (
                      <>
                        {richText(t("checkout.promoApplied"), { code: <b>{coupon.applied.code}</b> })}{" "}
                        <button type="button" className={cx(buttonClass("link"), "!text-[13px]")} onClick={() => void coupon.onRemove()}>
                          {coupon.removing ? t("checkout.promoRemoving") : t("checkout.promoRemove")}
                        </button>
                      </>
                    ),
                  }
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
            <div className="mt-[18px] flex flex-col gap-[10px]">
              {/* Tabby's official snippet for the amount to pay (Tabby QA); only where checkout offers Tabby. */}
              {payable == null || !bag.currency ? null : <TabbyPromoSnippet amount={payable} currency={bag.currency} source="cart" />}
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
                  className="relative w-full overflow-hidden !h-[52px] !rounded-[16px] !text-[16px] aria-busy:!opacity-100 aria-busy:cursor-progress"
                >
                  <BusyLabel fill busy={checkoutBusy} status={bag.syncing ? t("bag.updatingBag") : t("bag.pageChecking")}>
                    {t("bag.pageCheckout")}
                  </BusyLabel>
                </Button>
              </div>
              <SapilLink href="/products" className={cx(buttonClass("link"), "self-center !text-[14px]")}>
                {t("bag.continueShopping")}
              </SapilLink>
              <ReturnTermsNote
                className="text-[12px] leading-[1.5] text-sapil-muted text-center"
                linkClassName="font-[600] text-sapil-accent underline underline-offset-[3px]"
              />
            </div>
          }
          trust={[t("bag.pageSecure")]}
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
