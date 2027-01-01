"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { OrderMoneyRows } from "./OrderMoneyRows";
import { cancelledBoxMessage, subscriptionBoxLine, subscriptionHref } from "../utils/subscriptionBox";
import { useFailureToast, useSuccessToast } from "@/components/ui/Toaster";
import { countryLabel } from "@/features/account/utils/addressDisplay";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { linkSlots } from "@/lib/i18n/TextWithLinks";
import { ReplacementForLine } from "./ReplacementForLine";
import type { Translator } from "@/lib/i18n/messages";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useState, type ReactNode } from "react";
import { Package } from "lucide-react";
import { PageLoading } from "@/components/ui/PageLoading";
import {
  type CancelItemInput,
  type CancellationWindow,
} from "@/features/account/api/customerOrders.service";
import { CancelItemsPicker } from "./CancelItemsPicker";
import { OrderRefundsPanel } from "./OrderRefundsPanel";
import { StopOrderButton, StopOrderPrompt, useStopOrderPrompt } from "./StopOrderBlock";
import { cancellableOrderLines, cancellableUnits, type CancellableLine } from "../utils/cancelItems";
import { AccountPageShell } from "@/features/account/components/AccountPageShell";
import { AccountStatusPill } from "@/features/account/components/AccountStatus";
import { accountContainer } from "@/features/account/constants/accountLayout";
import { orderDeliveryLabel } from "@/features/checkout/utils/methodLabels";
import { orderPaymentText } from "../utils/paidWithText";
import { BankTransferDetails } from "./BankTransferDetails";
import { formatMoney } from "@/lib/format/money";
import { OrderTrackingPanel } from "@/features/tracking/components/OrderTrackingPanel";
import { customerOrderNote, formatOrderDate, customerOrderStatusDisplay } from "../utils/orderStatus";
import { OrderAppliedOffers } from "@/features/promotions/components/OrderAppliedOffers";
import { hasOrderLoyaltySection, OrderRewardNote } from "@/features/loyalty/components/OrderRewardNote";
import { useOrderReward } from "@/features/loyalty/hooks/useOrderReward";
import {
  accountCol,
  accountCrumbs,
  accountEyebrow,
  accountHead,
  accountLayout,
  accountLede,
  accountOrderCta,
  accountPageHeading,
  accountPanel,
  accountPanelBody,
  accountPanelHead,
  accountPanelTitle,
  accountPrimaryCta,
  orderCancel,
  orderCancelBtn,
  orderCancelConfirm,
  orderDetailBlock,
  orderDetailText,
  orderFactLabel,
  orderHeadMeta,
  orderLineMeta,
  orderLineName,
  orderLinePrice,
  orderLines,
  orderNotice,
  orderNoticeTone,
  orderSave,
  orderTotals,
} from "@/styles/accountChrome";
import { crumbsList } from "@/styles/shopChrome";
import {
  orderGlance,
  orderGlanceItem,
  orderGlanceLabel,
  orderGlanceValue,
  orderGrandTotal,
  orderItemPrice,
  orderItemRow,
  orderItemThumb,
} from "@/styles/orderDetailChrome";
import { AfterSalesRequestsPanel, AfterSalesStart } from "@/features/afterSales/components/OrderAfterSalesPanels";
import { useOrderAfterSales } from "@/features/afterSales/hooks/useOrderAfterSales";
import { HistoricalGiftNote } from "./HistoricalGiftNote";
import { OrderGiftPrice, OrderLineOffers, OrderLinePrice, orderLineAmount } from "./OrderLineOffers";
import { distinctSize } from "@/features/cart/utils/distinctSize";
import { trackingSummaryFromDetail } from "../utils/trackingFallback";
import { useCancellationCountdown, useCustomerOrderDetail, type OrderCancelError } from "../hooks/useCustomerOrders";
import { StaffDiscountSummary } from "@/features/employeeBenefits/components/StaffDiscountSummary";
import { readEmployeeCheckout } from "@/features/employeeBenefits/types/employeeCheckout";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { orderDisplayNumber } from "@/features/orders/utils/orderDisplayNumber";
import { NotFoundState } from "@/components/ui/NotFoundState";
import { BusyLabel } from "@/components/ui/BusyContent";
import { SizedImage } from "@/components/ui/SizedImage";

type Feedback = { tone: keyof typeof orderNoticeTone; text: string };

export function cancelErrorText(error: OrderCancelError, t: Translator): string {
  if (error === "closed") return t("orders.cancel.closed");
  if (error === "notFound") return t("orders.notFound");
  if (error === "failed") return t("orders.cancel.failed");
  return error.message;
}

function Panel({
  title,
  flush = false,
  children,
}: {
  title: string;
  /** The body brings its own padding (item rows). */
  flush?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={accountPanel}>
      <header className={accountPanelHead}>
        <h2 className={accountPanelTitle}>{title}</h2>
      </header>
      {flush ? children : <div className={accountPanelBody}>{children}</div>}
    </section>
  );
}

function AddressBlock({
  label,
  address,
}: {
  label: string;
  address: { fullName: string | null; address1: string | null; city: string | null; countryCode: string | null };
}) {
  const locale = useShopLocale();
  return (
    <div className={orderDetailBlock}>
      <p className={orderFactLabel}>{label}</p>
      <address className={orderDetailText}>
        {address.fullName ? <b>{address.fullName}</b> : null}
        {address.address1 ? <span className="block">{address.address1}</span> : null}
        {/* The country by name in the page language ("United Arab Emirates"), not its code ("AE"). */}
        <span className="block">
          {[address.city, address.countryCode ? countryLabel(address.countryCode, locale) : null].filter(Boolean).join(", ")}
        </span>
      </address>
    </div>
  );
}

/**
 * Countdown for the cancellation window. Counts from the server's
 * `remainingSeconds` at fetch time rather than `endsAt`, so a skewed device
 * clock can't show a window that's already closed.
 */
export function CancelOrderPanel({
  orderId,
  window: cw,
  fetchedAt,
  pending,
  onConfirm,
  onExpired,
  cancellableLines,
  hasGifts,
  currency,
  pendingItems,
  itemsCancelledAt,
  onConfirmItems,
}: {
  orderId: string;
  window: CancellationWindow;
  fetchedAt: number;
  pending: boolean;
  onConfirm: () => void;
  onExpired: () => void;
  /** Paid items the customer may cancel one by one (empty: whole order only). */
  cancellableLines: CancellableLine[];
  hasGifts: boolean;
  currency: string;
  pendingItems: boolean;
  itemsCancelledAt: number;
  onConfirmItems: (items: CancelItemInput[]) => void;
}) {
  const t = useShopCopy();
  const [confirming, setConfirming] = useState(false);
  const [picking, setPicking] = useState(false);
  const [closedAt, setClosedAt] = useState(0);
  const { remaining, mmss } = useCancellationCountdown(cw, fetchedAt, onExpired);
  // Close the picker once a cancel of some items went through.
  if (itemsCancelledAt > closedAt) {
    setClosedAt(itemsCancelledAt);
    setPicking(false);
  }

  if (remaining <= 0) return null;

  const units = cancellableUnits(cancellableLines);
  const canPick = cw.canCancelItems === true && units > 1;

  const countdown = (
    <p className="m-0 mt-0.5 text-caption">
      {t("orders.cancel.closesIn")}{" "}
      <span className="font-semibold tabular-nums" aria-live="off">
        {mmss}
      </span>
    </p>
  );

  if (picking && canPick) {
    return (
      <div className={orderCancel}>
        <div className="grid w-full gap-3">
          {countdown}
          <CancelItemsPicker
            orderId={orderId}
            lines={cancellableLines}
            hasGifts={hasGifts}
            currency={currency}
            pending={pendingItems}
            onConfirm={onConfirmItems}
            onBack={() => setPicking(false)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={orderCancel}>
      <div>
        <p className="m-0 text-body-sm font-semibold">{t("orders.cancel.stillCan")}</p>
        {countdown}
      </div>
      {confirming ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-caption">{t("orders.cancel.confirm")}</span>
          <button aria-busy={Boolean(pending) || undefined} type="button" disabled={pending} onClick={onConfirm} className={orderCancelConfirm}>
            <BusyLabel busy={Boolean(pending)} status={t("orders.cancel.cancelling")}>{t("orders.cancel.yes")}</BusyLabel>
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirming(false)}
            className="cursor-pointer border-0 bg-transparent p-0 text-caption font-medium text-inherit underline underline-offset-2 [font:inherit]"
          >
            {t("orders.cancel.keep")}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {canPick ? (
            <button
              type="button"
              disabled={pendingItems}
              onClick={() => setPicking(true)}
              className={orderCancelBtn}
            >
              {t("orders.cancel.someItems")}
            </button>
          ) : null}
          <button type="button" onClick={() => setConfirming(true)} className={orderCancelBtn}>
            {t("orders.cancel.button")}
          </button>
        </div>
      )}
    </div>
  );
}

export function AccountOrderDetailPageView({ orderId }: { orderId: string }) {
  const {
    detailQuery,
    trackingSummary: trackingFromHook,
    timeline,
    showCancel,
    cancel,
    cancelling,
    cancelItems,
    cancellingItems,
    itemsCancelledAt,
    cancelResult,
    cancelFailure,
    refreshOrder,
    customerRefunds: refundsFromHook,
    promotions,
  } = useCustomerOrderDetail(orderId);
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const orderReward = useOrderReward(orderId);
  const stopPrompt = useStopOrderPrompt({ orderId }, detailQuery.data?.stopRequest);
  const afterSales = useOrderAfterSales({
    orderId,
    customerState: detailQuery.data?.order.customerState,
  });
  const feedback: Feedback | null = cancelResult
    ? cancelResult
    : cancelFailure
      ? { tone: "error", text: cancelErrorText(cancelFailure, t) }
      : null;
  // U115: the outcome of "Cancel order" is also a toast (the line above the order stays).
  useSuccessToast(feedback?.tone === "success" ? feedback.text : null);
  useFailureToast(feedback?.tone === "error" ? feedback.text : null, { inline: true });

  if (detailQuery.isPending) {
    return (
      <AccountPageShell>
        <PageLoading label={t("orders.loadingOne")} />
      </AccountPageShell>
    );
  }

  const data = detailQuery.data;
  if (detailQuery.isError || !data) {
    return (
      <AccountPageShell>
        <div className={accountContainer}>
          <NotFoundState
            title={t("orders.notFoundTitle")}
            body={t("orders.notFound")}
            backHref="/account/orders"
            backLabel={t("orders.backToHistory")}
          />
        </div>
      </AccountPageShell>
    );
  }

  const { order, cancellationWindow } = data;
  const { label, tone } = customerOrderStatusDisplay(order.customerState, t);
  const note = customerOrderNote(order.customerState, t);
  const currency = order.currency;
  const reference = orderDisplayNumber(order) ?? orderId.slice(0, 8).toUpperCase();
  const shippingAddress = order.addresses.find((a) => a.addressType === "SHIPPING");
  const billingAddress = order.addresses.find((a) => a.addressType === "BILLING");
  const trackingSummary = trackingFromHook ?? trackingSummaryFromDetail(data);
  const payable = order.customerState.payable;
  const cancelledBox = cancelledBoxMessage(order.customerState);
  const needsSupport = order.customerState.stopped === "FAILED" || order.customerState.stopped === "REVIEW";
  const activeLines = order.lines.filter((line) => !line.cancelled);
  const itemCount = activeLines.reduce((sum, line) => sum + (Number.parseInt(line.quantity, 10) || 1), 0);
  const cancellableLines = cancellableOrderLines(activeLines);
  const refunds = refundsFromHook;
  const staffCheckout = readEmployeeCheckout((order as { staffPurchase?: unknown }).staffPurchase);
  // Only a staff order shows the staff discount (owner, 2027-01-01): one the discount was applied to.
  // A shopper linked to an employee record whose order got no staff price sees nothing about it.
  const staffQuote =
    staffCheckout && (staffCheckout.pricingApplied || staffCheckout.lines.some((line) => line.status === "APPLIED"))
      ? staffCheckout
      : null;

  return (
    <AccountPageShell>
      <div className={accountContainer}>
        <nav aria-label={t("account.breadcrumbNav")} className={accountCrumbs}>
          <ol className={crumbsList} role="list">
            <li>
              <LocaleLink href="/">{t("home")}</LocaleLink>
            </li>
            <li>
              <LocaleLink href="/account/orders">{t("account.tab.orders")}</LocaleLink>
            </li>
            <li aria-current="page">{reference}</li>
          </ol>
        </nav>

        <header className={accountHead}>
          <div className="min-w-0">
            <p className={accountEyebrow}>{t("account.orderLabel")}</p>
            <h1 className={`${accountPageHeading} break-words`}>{reference}</h1>
            <p className={orderHeadMeta}>
              <AccountStatusPill label={label} tone={tone} />
              {note ? <AccountStatusPill {...note} /> : null}
              <span className={`${accountLede} mt-0!`}>{t("account.itemCount", { count: itemCount })}</span>
            </p>
            <ReplacementForLine
              replacementFor={order.replacementFor}
              text={t("orders.replacementFor", linkSlots(["order"]))}
              linked
              className={accountLede}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {payable ? (
              <LocaleLink
                href={`/checkout/payment/cancel?orderId=${encodeURIComponent(order.orderId)}`}
                className={accountPrimaryCta}
              >
                {t("orders.completePayment")}
              </LocaleLink>
            ) : (
              <AfterSalesStart state={afterSales} />
            )}
          </div>
        </header>

        {/* Order at a glance: when it was placed, what it came to, how it comes and how it was paid. */}
        <dl className={orderGlance}>
          <div className={orderGlanceItem}>
            <dt className={orderGlanceLabel}>{t("orders.step.placed")}</dt>
            <dd className={orderGlanceValue}>{formatOrderDate(order.createdAt, { long: true, locale, timeZone })}</dd>
          </div>
          <div className={orderGlanceItem}>
            <dt className={orderGlanceLabel}>{t("orders.total")}</dt>
            <dd className={orderGlanceValue}>{formatMoney(Number(order.totals.total), currency)}</dd>
          </div>
          <div className={orderGlanceItem}>
            <dt className={orderGlanceLabel}>{t("orders.delivery")}</dt>
            <dd className={orderGlanceValue}>{orderDeliveryLabel(order.selectedDeliveryMethod, t, locale)}</dd>
          </div>
          <div className={orderGlanceItem}>
            <dt className={orderGlanceLabel}>{t("orders.payment")}</dt>
            <dd className={orderGlanceValue}>{orderPaymentText(order, t, locale)}</dd>
          </div>
        </dl>

        {order.bankTransfer ? (
          <div className="mb-5">
            <Panel title={t("orders.bankTransfer.title")}>
              <BankTransferDetails transfer={order.bankTransfer} />
            </Panel>
          </div>
        ) : null}

        {data.subscription ? (
          // D50/D51: a subscription box says which subscription and month it is, and how boxes are
          // changed (from the subscription; customer care stops a box). It is never cancelled here.
          <section
            aria-labelledby="order-subscription-box"
            className="mb-5 flex flex-col gap-2 rounded-lg border border-[#E6DCCB] bg-[#FBF7F1] px-5 py-4"
          >
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#8E4636] px-2.5 py-1 text-caption font-semibold leading-none text-white">
              <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M2.5 8a5.5 5.5 0 0 1 9.4-3.9M13.5 8a5.5 5.5 0 0 1-9.4 3.9M12 1.8v2.6H9.4M4 14.2v-2.6h2.6" />
              </svg>
              {t("orders.subBox.chip")}
            </span>
            <h2 id="order-subscription-box" className="m-0 text-body font-semibold text-sa-primary">
              {subscriptionBoxLine(data.subscription, t, locale)}
            </h2>
            {cancelledBox ? <p className="m-0 text-label font-semibold leading-relaxed text-sa-primary">{t(cancelledBox)}</p> : null}
            {/* Once it has shipped or was cancelled, there is no box to stop: only the coming months can change. */}
            <p className="m-0 text-label leading-relaxed text-sa-secondary">
              {t(cancelledBox || order.shipments.length > 0 || (order.customerState.progressStep ?? 0) >= 3 ? "orders.subBox.helpShipped" : "orders.subBox.help")}
            </p>
            <LocaleLink href={subscriptionHref(data.subscription)} className="w-fit text-label font-semibold text-terra underline underline-offset-2">
              {t("orders.subBox.manage")}
            </LocaleLink>
          </section>
        ) : null}


        {feedback || (showCancel && cancellationWindow) || needsSupport ? (
          <div className="mb-5 flex flex-col gap-3">
            {feedback ? (
              <p className={`${orderNotice} ${orderNoticeTone[feedback.tone]}`} role="status">
                {feedback.text}
              </p>
            ) : null}

            {showCancel && cancellationWindow ? (
              <CancelOrderPanel
                orderId={order.orderId}
                cancellableLines={cancellableLines}
                hasGifts={activeLines.some((line) => line.isGift)}
                currency={currency}
                pendingItems={cancellingItems}
                itemsCancelledAt={itemsCancelledAt}
                onConfirmItems={cancelItems}
                window={cancellationWindow}
                fetchedAt={detailQuery.dataUpdatedAt}
                pending={cancelling}
                onConfirm={() => {
                  cancel();
                }}
                onExpired={refreshOrder}
              />
            ) : null}

            {needsSupport ? (
              <p className={`${orderNotice} ${orderNoticeTone.info}`}>
                {t("orders.needHelp")}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className={accountLayout}>
          {/* Progress first, then what was ordered, then the shipment history. */}
          <OrderTrackingPanel summary={trackingSummary} timeline={timeline}>
            <Panel title={t("orders.items", { count: activeLines.length })} flush>
              <ul className={orderLines} role="list">
                {order.lines.map((line) => {
                  const quantity = Number.parseInt(line.quantity, 10) || 1;
                  const lineCurrency = line.currencyCode || currency;
                  return (
                    <li key={line.orderLineId} className={orderItemRow}>
                      <span className={orderItemThumb} aria-hidden="true">
                        {line.imageUrl ? (
                          <SizedImage width={72} src={line.imageUrl} alt="" loading="lazy" />
                        ) : (
                          <Package size={20} strokeWidth={1.6} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={orderLineName}>{titleWords(line.productName ?? line.sku)}</p>
                        <p className={orderLineMeta}>
                          {[
                            // The bag's rule: no "Default Title" placeholder, no size that only repeats the name.
                            distinctSize(line.productName ?? line.sku, line.variantName),
                            line.cancelled ? t("orders.line.cancelled") : null,
                            line.isGift ? t("orders.freeGift") : null,
                            t("orders.qty", { count: quantity }),
                            quantity > 1 && !line.isGift
                              ? t("orders.each", { price: formatMoney(Number(line.unitPrice), lineCurrency) })
                              : null,
                            line.sku,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {/* What the bag showed with the product: bundle pill and offer tags (the bag's own pieces). */}
                        <OrderLineOffers promotions={promotions} line={line} currency={currency} locale={locale} />
                      </div>
                      {line.cancelled ? (
                        <p className={`${orderLinePrice} ${orderItemPrice} text-sa-muted line-through`}>
                          {line.isGift ? t("orders.free") : formatMoney(orderLineAmount(promotions, line, currency), lineCurrency)}
                        </p>
                      ) : line.isGift ? (
                        <OrderGiftPrice line={line} currency={currency} className={`${orderLinePrice} ${orderItemPrice}`} />
                      ) : (
                        <OrderLinePrice promotions={promotions} line={line} currency={currency} className={`${orderLinePrice} ${orderItemPrice}`} />
                      )}
                    </li>
                  );
                })}
              </ul>
            </Panel>
            <AfterSalesRequestsPanel state={afterSales} source={{ mode: "customer", orderId: order.orderId }} />
          </OrderTrackingPanel>

          <aside className={accountCol} aria-label={t("orders.summaryAndDelivery")}>
            <Panel title={t("orders.summary")}>
              <dl className={orderTotals}>
                {/* The one rule for every money summary (UAE-G1079): with the gift card, points and
                    what the payment method collected (D82), and no second "Discount" row for the
                    offers listed above the total (AUD-05). */}
                <OrderMoneyRows
                  totals={order.totals}
                  taxDisplay={order.taxDisplay}
                  currency={currency}
                  paymentLabel={orderPaymentText(order, t, locale)}
                  listedOffers={order.appliedOffers}
                  hasCancelledItems={activeLines.length < order.lines.length}
                  totalClassName={orderGrandTotal}
                  saveClassName={orderSave}
                  beforeTotal={
                    <>
                      <HistoricalGiftNote snapshot={promotions} lines={activeLines} currency={currency} className={orderLineMeta} />
                      {/* The order's own offers with the names it was placed with (QA-97). */}
                      <OrderAppliedOffers offers={order.appliedOffers} currency={currency} amountClassName={orderSave} />
                    </>
                  }
                />
              </dl>
            </Panel>

            <Panel title={t("orders.deliveryAndPayment")}>
              {shippingAddress ? <AddressBlock label={t(order.selectedDeliveryMethod?.pickupPoint ? "orders.yourAddress" : "orders.shipTo")} address={shippingAddress} /> : null}
              {billingAddress ? <AddressBlock label={t("orders.billTo")} address={billingAddress} /> : null}
              {/* The delivery method and payment sit in the strip under the title. */}
            </Panel>

            {hasOrderLoyaltySection(orderReward) ? (
              <Panel title={t("account.tab.rewards")}>
                <OrderRewardNote reward={orderReward} showHeading={false} />
              </Panel>
            ) : null}

            <OrderRefundsPanel refunds={refunds} currency={currency} />

            {/* "I no longer want this order": a quiet button low on the page, not a banner or a header
                action (owner, 2027-01-01); its short confirm opens right here. */}
            <div className="flex flex-col items-start gap-3 empty:hidden">
              <StopOrderButton prompt={stopPrompt} className={accountOrderCta} />
              <StopOrderPrompt prompt={stopPrompt} />
            </div>

            {staffQuote ? (
              <Panel title={t("orders.staffDiscount")}>
                <StaffDiscountSummary checkout={staffQuote} currency={currency} surface="order" />
              </Panel>
            ) : null}
          </aside>
        </div>
      </div>
    </AccountPageShell>
  );
}

/** "Visa •••• 4242" for the saved card that paid; null when the order doesn't know one. */
