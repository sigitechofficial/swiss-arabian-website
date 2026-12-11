"use client";

import { TaxSummaryRow } from "@/features/cart/components/TaxSummaryRow";
import { subscriptionBoxLine, subscriptionHref } from "../utils/subscriptionBox";
import { useFailureToast, useSuccessToast } from "@/components/ui/Toaster";
import { cardSchemeName, maskedCardDigits } from "@/lib/format/cardScheme";
import { countryLabel } from "@/features/account/utils/addressDisplay";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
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
import { cancellableOrderLines, cancellableUnits, type CancellableLine } from "../utils/cancelItems";
import { AccountPageShell } from "@/features/account/components/AccountPageShell";
import { AccountStatusPill } from "@/features/account/components/AccountStatus";
import { accountContainer } from "@/features/account/constants/accountLayout";
import { orderDeliveryLabel, orderPaymentLabel } from "@/features/checkout/utils/methodLabels";
import { formatMoney } from "@/lib/format/money";
import { OrderTrackingPanel } from "@/features/tracking/components/OrderTrackingPanel";
import { formatOrderDate, orderStatusDisplay } from "../utils/orderStatus";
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
  orderLine,
  orderLineMeta,
  orderLineName,
  orderLinePrice,
  orderLineThumb,
  orderLines,
  orderNotice,
  orderNoticeTone,
  orderSave,
  orderTotalRow,
  orderTotals,
} from "@/styles/accountChrome";
import { crumbsList, pageTitle } from "@/styles/shopChrome";
import { AfterSalesRequestsPanel, AfterSalesStart } from "@/features/afterSales/components/OrderAfterSalesPanels";
import { useOrderAfterSales } from "@/features/afterSales/hooks/useOrderAfterSales";
import { HistoricalGiftNote } from "./HistoricalGiftNote";
import { HistoricalLineDiscount } from "./HistoricalLineDiscount";
import { trackingSummaryFromDetail } from "../utils/trackingFallback";
import {
  refundHeadlineAmount,
  refundPartText,
  refundStateDisplay,
  type CustomerRefund,
} from "../utils/orderRefunds";
import { useCancellationCountdown, useCustomerOrderDetail, type OrderCancelError } from "../hooks/useCustomerOrders";
import { StaffDiscountSummary } from "@/features/employeeBenefits/components/StaffDiscountSummary";
import { readEmployeeCheckout } from "@/features/employeeBenefits/types/employeeCheckout";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { orderDisplayNumber } from "@/features/orders/utils/orderDisplayNumber";
import { NotFoundState } from "@/components/ui/NotFoundState";
import { BusyLabel } from "@/components/ui/BusyContent";

type Feedback = { tone: keyof typeof orderNoticeTone; text: string };

function cancelErrorText(error: OrderCancelError, t: Translator): string {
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

/** One refund: amount, state, where each share goes back, and its reference. */
function RefundEntry({
  refund,
  currency,
  t,
  locale,
  timeZone,
}: {
  refund: CustomerRefund;
  currency: string;
  t: Translator;
  locale: string;
  timeZone: string;
}) {
  const { label, note, tone } = refundStateDisplay(refund.state, t, refund.parts);
  const amount = refundHeadlineAmount(refund);
  const refundCurrency = refund.currency ?? currency;
  const date =
    refund.state === "completed" && refund.completedAt
      ? t("orders.refund.completedOn", { date: formatOrderDate(refund.completedAt, { timeZone, locale }) })
      : refund.requestedAt
        ? t("orders.refund.requestedOn", { date: formatOrderDate(refund.requestedAt, { timeZone, locale }) })
        : null;
  return (
    <li className="grid gap-2 border-b border-[var(--line)] pb-4 last:border-b-0 last:pb-0 text-label leading-relaxed text-sa-primary">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {amount ? (
          <p className="m-0 font-semibold" dir="ltr">
            {formatMoney(Number(amount), refundCurrency)}
          </p>
        ) : null}
        <AccountStatusPill label={label} tone={tone} />
      </div>
      {refund.parts.length > 0 ? (
        <div>
          <p className={`${orderFactLabel} m-0`}>{t("orders.refund.goesTo")}</p>
          <ul className="m-0 mt-1 grid list-none gap-1.5 p-0">
            {refund.parts.map((part, index) => (
              <li key={`${part.type}-${index}`} className="flex items-start justify-between gap-3">
                <span className="min-w-0 break-words">{refundPartText(part, refundCurrency, t)}</span>
                <span
                  className={`shrink-0 text-caption ${part.state === "done" ? "font-semibold text-[#1a7338]" : "text-sa-muted"}`}
                >
                  {part.state === "done" ? t("orders.refund.part.done") : t("orders.refund.part.pending")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className="m-0 text-sa-secondary">{note}</p>
      {refund.refundNumber || date ? (
        <p className="m-0 text-caption text-sa-muted">
          {[refund.refundNumber ? t("orders.reference", { id: refund.refundNumber }) : null, date]
            .filter(Boolean)
            .join(" · ")}
        </p>
      ) : null}
    </li>
  );
}

/**
 * Countdown for the cancellation window. Counts from the server's
 * `remainingSeconds` at fetch time rather than `endsAt`, so a skewed device
 * clock can't show a window that's already closed.
 */
function CancelOrderPanel({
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
  } = useCustomerOrderDetail(orderId);
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const orderReward = useOrderReward(orderId);
  const afterSales = useOrderAfterSales({
    orderId,
    status: detailQuery.data?.order.status ?? "",
    fulfillmentStatus: detailQuery.data?.order.fulfillmentStatus,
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
  const { label, tone } = orderStatusDisplay(order.status, t);
  const currency = order.currency;
  const reference = orderDisplayNumber(order) ?? orderId.slice(0, 8).toUpperCase();
  const shippingAddress = order.addresses.find((a) => a.addressType === "SHIPPING");
  const billingAddress = order.addresses.find((a) => a.addressType === "BILLING");
  const trackingSummary = trackingFromHook ?? trackingSummaryFromDetail(data);
  const payable = order.customerState.payable;
  const needsSupport = order.status === "FAILED" || order.status === "MANUAL_REVIEW";
  const activeLines = order.lines.filter((line) => !line.cancelled);
  const itemCount = activeLines.reduce((sum, line) => sum + (Number.parseInt(line.quantity, 10) || 1), 0);
  const cancellableLines = cancellableOrderLines(activeLines);
  const refunds = refundsFromHook;
  const staffQuote = readEmployeeCheckout(
    (order as { staffPurchase?: unknown }).staffPurchase ??
      (
        order.promotionSnapshot as
          | { staffPurchase?: unknown; employeeCheckout?: unknown }
          | null
          | undefined
      )?.staffPurchase ??
      (
        order.promotionSnapshot as
          | { staffPurchase?: unknown; employeeCheckout?: unknown }
          | null
          | undefined
      )?.employeeCheckout,
  );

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
            <h1 className={`${pageTitle} break-words`}>{reference}</h1>
            <p className={orderHeadMeta}>
              <AccountStatusPill label={label} tone={tone} />
              <span className={`${accountLede} mt-0!`}>
                {t("orders.placedOn", { date: formatOrderDate(order.createdAt, { long: true, locale, timeZone }) })} ·{" "}
                {t("account.itemCount", { count: itemCount })}
              </span>
            </p>
          </div>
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
        </header>

        {data.subscription ? (
          // D50/D51: a subscription box says which subscription and month it is, and how boxes are
          // changed (from the subscription; customer care stops a box). It is never cancelled here.
          <section
            aria-labelledby="order-subscription-box"
            className="mb-[clamp(20px,3vw,28px)] flex flex-col gap-2 rounded-lg border border-[#E6DCCB] bg-[#FBF7F1] px-5 py-4"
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
            {/* Once it has shipped, there is no box to stop: only the coming months can change. */}
            <p className="m-0 text-label leading-relaxed text-sa-secondary">
              {t(order.shipments.length > 0 || order.status === "DELIVERED" ? "orders.subBox.helpShipped" : "orders.subBox.help")}
            </p>
            <LocaleLink href={subscriptionHref(data.subscription)} className="w-fit text-label font-semibold text-terra underline underline-offset-2">
              {t("orders.subBox.manage")}
            </LocaleLink>
          </section>
        ) : null}

        {feedback || (showCancel && cancellationWindow) || needsSupport ? (
          <div className="mb-[clamp(20px,3vw,28px)] flex flex-col gap-3">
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
                    <li key={line.orderLineId} className={orderLine}>
                      <span className={orderLineThumb} aria-hidden="true">
                        {line.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={line.imageUrl} alt="" loading="lazy" />
                        ) : (
                          <Package size={20} strokeWidth={1.6} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={orderLineName}>{line.productName ?? line.sku}</p>
                        <p className={orderLineMeta}>
                          {[
                            // "Default Title" is the placeholder a single-variant product carries, not a size.
                            line.variantName &&
                            line.variantName !== line.productName &&
                            line.variantName.trim().toLowerCase() !== "default title"
                              ? line.variantName
                              : null,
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
                        <HistoricalLineDiscount
                          snapshot={line.promotionSnapshot}
                          currency={lineCurrency}
                          className={orderLineMeta}
                        />
                      </div>
                      <p className={`${orderLinePrice} ${line.cancelled ? "text-sa-muted line-through" : ""}`}>
                        {line.isGift ? t("orders.free") : formatMoney(Number(line.lineTotal), lineCurrency)}
                      </p>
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
                <div>
                  <dt>{t("orders.subtotal")}</dt>
                  <dd>{formatMoney(Number(order.totals.subtotal), currency)}</dd>
                </div>
                {Number(order.totals.discount) > 0 ? (
                  <div>
                    <dt>{t("orders.discount")}</dt>
                    <dd className={orderSave}>−{formatMoney(Number(order.totals.discount), currency)}</dd>
                  </div>
                ) : null}
                <div>
                  <dt>{t("orders.shipping")}</dt>
                  <dd>
                    {Number(order.totals.shipping) > 0 ? formatMoney(Number(order.totals.shipping), currency) : t("orders.free")}
                  </dd>
                </div>
                <TaxSummaryRow display={order.taxDisplay} amount={order.totals.tax} currency={currency} />
                <HistoricalGiftNote snapshot={order.promotionSnapshot} className={orderLineMeta} />
                {/* The order's own offers with the names it was placed with (QA-97). It used to
                    read a snapshot this answer does not carry, so it showed the bag's offers. */}
                <OrderAppliedOffers offers={order.appliedOffers} currency={currency} amountClassName={orderSave} />
                <div className={orderTotalRow}>
                  <dt>{t("orders.total")}</dt>
                  <dd>{formatMoney(Number(order.totals.total), currency)}</dd>
                </div>
              </dl>
            </Panel>

            <Panel title={t("orders.deliveryAndPayment")}>
              {shippingAddress ? <AddressBlock label={t("orders.shipTo")} address={shippingAddress} /> : null}
              {billingAddress ? <AddressBlock label={t("orders.billTo")} address={billingAddress} /> : null}
              <dl className={`${orderDetailBlock} m-0 grid grid-cols-2 gap-4`}>
                <div>
                  <dt className={orderFactLabel}>{t("orders.delivery")}</dt>
                  <dd className={`${orderDetailText} font-medium text-[var(--ink,#241f1b)]!`}>
                    {orderDeliveryLabel(order.selectedDeliveryMethod, t, locale)}
                  </dd>
                </div>
                <div>
                  <dt className={orderFactLabel}>{t("orders.payment")}</dt>
                  <dd className={`${orderDetailText} font-medium text-[var(--ink,#241f1b)]!`}>
                    {/* The card that paid when the order knows it (subscription boxes), else the method's name. */}
                    {orderCardLabel(order.selectedPaymentMethod?.card, t) ?? orderPaymentLabel(order.selectedPaymentMethod, t, locale)}
                  </dd>
                </div>
              </dl>
            </Panel>

            {hasOrderLoyaltySection(orderReward) ? (
              <Panel title={t("account.tab.rewards")}>
                <OrderRewardNote reward={orderReward} showHeading={false} />
              </Panel>
            ) : null}

            {refunds.length > 0 ? (
              <Panel title={t("orders.refunds")}>
                <ul className="m-0 grid list-none gap-4 p-0">
                  {refunds.map((refund, index) => (
                    <RefundEntry
                      key={refund.refundId ?? `refund-${index}`}
                      refund={refund}
                      currency={currency}
                      t={t}
                      locale={locale}
                      timeZone={timeZone}
                    />
                  ))}
                </ul>
              </Panel>
            ) : null}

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
function orderCardLabel(
  card: { brand: string | null; last4: string | null } | null | undefined,
  t: (key: "subs.card.card") => string,
): string | null {
  const digits = maskedCardDigits(card?.last4);
  if (!card || !digits) return null;
  return `${cardSchemeName(card.brand) ?? t("subs.card.card")} ${digits}`;
}
