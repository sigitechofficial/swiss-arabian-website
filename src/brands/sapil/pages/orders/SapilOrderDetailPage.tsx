"use client";

import { SapilBankTransfer } from "../../components/orders/SapilBankTransfer";
import { SapilAfterSalesRequests, SapilAfterSalesStart } from "../../components/afterSales/SapilAfterSales";
import { useOrderAfterSales } from "@/features/afterSales/hooks/useOrderAfterSales";
import { orderDeliveryLabel } from "@/features/checkout/utils/methodLabels";
import { orderPaymentText } from "@/features/orders/utils/paidWithText";
import { orderPaymentStage } from "@/features/orders/utils/orderPaymentStage";
import { useCustomerOrderDetail, type OrderCancelError } from "@/features/orders/hooks/useCustomerOrders";
import { cancellableOrderLines } from "@/features/orders/utils/cancelItems";
import { orderProgressStep } from "@/features/orders/utils/orderStatus";
import { intlLocale } from "@/lib/i18n/locales";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { linkSlots } from "@/lib/i18n/TextWithLinks";
import { ReplacementForLine } from "@/features/orders/components/ReplacementForLine";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { Button } from "../../ui";
import { buttonClass } from "../../ui/Button";
import { useSapilCopy, type SapilTranslator } from "../../i18n/SapilCopy";
import { SapilLink, richText, useSapilDate, useSapilMoney } from "../../components/commerce/shared";
import { OrderStatusPills, orderStatusPill } from "../../components/account/AccountChrome";
import { SapilStopOrder } from "../../components/orders/SapilStopOrder";
import { OrderSideCard, OrderStateCard, SapilOrderView, orderHeroTone } from "../../components/orders/SapilOrderView";
import { SapilCancelPanel, SapilRefunds } from "../../components/orders/SapilOrderAftercare";
import { AddressLines, itemCountOf, orderLines, orderSteps, orderTenders, orderTotals, sapilPaymentNote } from "../../components/orders/orderParts";
import { TrackingDetails, stoppedText, trackingStep, useDeliveryHighlight } from "../../components/orders/TrackingDetails";

function cancelErrorText(t: SapilTranslator, error: OrderCancelError): string {
  if (error === "closed") return t("account.odCancelClosed");
  if (error === "notFound") return t("account.odNotFound");
  if (error === "failed") return t("account.odCancelFailed");
  return error.message;
}

/**
 * `/account/orders/[id]`: one order in the v9 order layout, with tracking,
 * cancelling (whole order or some items), refunds, and returns / exchanges.
 * Same rules and data as Swiss Arabian (shared hooks); Sapil's own design.
 */
export function SapilOrderDetailPage({ orderId }: { orderId: string }) {
  const t = useSapilCopy();
  const money = useSapilMoney();
  const date = useSapilDate();
  const locale = useShopLocale();
  // The shared wording (method names, card word) in the page's language (D142).
  const shop = useShopCopy();
  const detail = useCustomerOrderDetail(orderId);
  const deliveryHighlight = useDeliveryHighlight();
  const { order } = detail;
  const afterSales = useOrderAfterSales({
    orderId,
    customerState: order?.customerState,
  });

  if (detail.loading) return <OrderStateCard busy title={t("account.odLoading")} />;
  if (detail.notFound || !order) {
    return (
      <OrderStateCard
        title={t("account.odNotFound")}
        actions={
          <Button href="/account/orders" LinkComponent={SapilLink}>
            {t("account.odAllOrders")}
          </Button>
        }
      />
    );
  }

  const currency = order.currency;
  const totals = orderTotals(t, money, order.totals, currency, order.taxDisplay, locale);
  const tracking = detail.trackingSummary;
  // The server's tracker step: the tracking answer's, else the order's own (UAE-G460).
  const step = tracking ? trackingStep(tracking) : orderProgressStep(order.customerState);
  const delivery = deliveryHighlight(tracking ?? null);
  const pill = orderStatusPill(t, order.customerState);
  const total = money(Number(order.totals.total), currency);
  const tenders = orderTenders(
    t,
    money,
    order.totals,
    currency,
    orderPaymentText(order, shop, locale),
    null,
    order.lines.some((line) => line.cancelled),
  );
  // What the payment method itself takes: less than the total when a gift card or points paid part.
  const charged = tenders.charged != null ? money(tenders.charged, currency) : total;
  const activeLines = order.lines.filter((line) => !line.cancelled);
  const feedback = detail.cancelResult
    ? detail.cancelResult.text
    : detail.cancelFailure
      ? cancelErrorText(t, detail.cancelFailure)
      : null;

  return (
    <SapilOrderView
      crumbs={[
        { label: t("account.home"), href: "/" },
        { label: t("account.ordersTitle"), href: "/account/orders" },
        // An order number reads left to right in every language (V24).
        { label: <bdi dir="ltr">{detail.reference}</bdi> },
      ]}
      tone={orderHeroTone(pill.tone)}
      eyebrow={
        <span>
          {richText(t("account.odEyebrow"), { number: <bdi dir="ltr">{detail.reference}</bdi>, date: <bdi>{date(order.createdAt)}</bdi> })}
        </span>
      }
      headline={
        <>
          {t("account.odOrder")}{" "}
          <span dir="ltr" className="order-ref">
            {detail.reference}
          </span>
        </>
      }
      intro={
        <>
          <OrderStatusPills state={order.customerState} />
          <ReplacementForLine
            replacementFor={order.replacementFor}
            text={t("account.odReplacementFor", linkSlots(["order"]))}
            linked
            className="mt-[10px]"
          />
        </>
      }
      highlight={
        delivery
          ? { ...delivery, detail: orderDeliveryLabel(order.selectedDeliveryMethod, shop, locale) }
          : { label: t("account.odTotalLabel"), value: total, detail: orderPaymentText(order, shop, locale) }
      }
      steps={step >= 0 ? orderSteps(t, step, order.customerState) : undefined}
      stopped={step < 0 ? stoppedText(t, order.customerState) : undefined}
      notices={
        <>
          <SapilBankTransfer transfer={order.bankTransfer} />
          <SapilAfterSalesStart state={afterSales} />
          <SapilStopOrder target={{ orderId: order.orderId }} stopRequest={detail.data?.stopRequest} />
          {feedback ? (
            <p className="bg-sapil-white rounded-[20px] py-[14px] px-[20px] mb-[20px] text-[14px]" role="status">
              {feedback}
            </p>
          ) : null}
          {detail.showCancel && detail.cancellationWindow ? (
            <SapilCancelPanel
              orderId={order.orderId}
              window={detail.cancellationWindow}
              fetchedAt={detail.fetchedAt}
              pending={detail.cancelling}
              onConfirm={detail.cancel}
              onExpired={detail.refreshOrder}
              cancellableLines={cancellableOrderLines(activeLines)}
              hasGifts={activeLines.some((line) => line.isGift)}
              currency={currency}
              pendingItems={detail.cancellingItems}
              itemsCancelledAt={detail.itemsCancelledAt}
              onConfirmItems={detail.cancelItems}
            />
          ) : null}
          {tracking ? <TrackingDetails summary={tracking} timeline={detail.timeline} /> : null}
        </>
      }
      itemsTitle={t("account.odItems", { count: itemCountOf(order.lines) })}
      lines={orderLines(t, money, order.lines, currency, detail.promotions, locale)}
      totals={totals.rows}
      grandTotal={totals.grandTotal}
      tenders={tenders.rows}
      vatNote={totals.vatNote}
      side={
        <>
          <OrderSideCard title={t("account.odDeliveryCard")}>
            {/* Collected from a pickup point: the parcel does not go to this address. */}
            {detail.shippingAddress && !order.selectedDeliveryMethod?.pickupPoint ? <AddressLines address={detail.shippingAddress} locale={intlLocale(locale)} /> : null}
            <p className="mt-[10px] text-sapil-ink-2 text-[14px]">{orderDeliveryLabel(order.selectedDeliveryMethod, shop, locale)}</p>
          </OrderSideCard>
          <OrderSideCard title={t("account.odPaymentCard")}>
            <p>
              {/* The card when the order has one ("Visa •••• 4242"), as on Swiss Arabian (D144). */}
              {orderPaymentText(order, shop, locale)}
              <br />
              <small className="text-[13px] text-sapil-ink-2">
                {order.customerState.stopped === "CANCELLED" ? null : sapilPaymentNote(t, shop, orderPaymentStage(order), charged)}
              </small>
            </p>
            {detail.payable ? (
              <Button
                href={`/checkout/payment/cancel?orderId=${encodeURIComponent(order.orderId)}`}
                LinkComponent={SapilLink}
                className="mt-[12px] !h-[44px] !px-[18px] !text-[14px]"
              >
                {t("account.ordersPay")}
              </Button>
            ) : null}
          </OrderSideCard>
          {detail.customerRefunds.length ? (
            <OrderSideCard title={t("account.odRefunds")}>
              <SapilRefunds refunds={detail.customerRefunds} currency={currency} />
            </OrderSideCard>
          ) : null}
          <OrderSideCard title={t("account.odHelp")} help>
            <p>{t("account.odHelpBody")}</p>
            <p className="mt-[10px] text-[14px]">
              {richText(t("account.odReturns"), {
                link: (
                  <SapilLink href="/account/returns" className="underline">
                    {t("account.odReturnsLink")}
                  </SapilLink>
                ),
              })}
            </p>
          </OrderSideCard>
        </>
      }
      after={
        <div className="mt-[20px]">
          <SapilAfterSalesRequests state={afterSales} source={{ mode: "customer", orderId: order.orderId }} />
        </div>
      }
      actions={
        <>
          <Button href="/account/orders" variant="line" LinkComponent={SapilLink}>
            {t("account.odAllOrders")}
          </Button>
          <SapilLink href="/products" className={buttonClass("link")}>
            {t("account.odContinue")}
          </SapilLink>
        </>
      }
    />
  );
}
