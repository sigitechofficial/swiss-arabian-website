"use client";

import { useOrderConfirmation } from "@/features/checkout/hooks/useOrderConfirmation";
import { orderDeliveryLabel } from "@/features/checkout/utils/methodLabels";
import { customerOrderStatus, customerOrderStatusDisplay, orderArrivalDate } from "@/features/orders/utils/orderStatus";
import { orderPaymentText } from "@/features/orders/utils/paidWithText";
import { orderPaymentStage } from "@/features/orders/utils/orderPaymentStage";
import { intlLocale } from "@/lib/i18n/locales";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { Button, Serif } from "../../ui";
import { buttonClass } from "../../ui/Button";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink, richText, useSapilDate, useSapilMoney } from "../../components/commerce/shared";
import { CopyValue } from "../../components/orders/CopyValue";
import { SapilBankTransfer } from "../../components/orders/SapilBankTransfer";
import { OrderSideCard, OrderStateCard, SapilOrderView, orderHeroTone, type OrderTone } from "../../components/orders/SapilOrderView";
import { stoppedText } from "../../components/orders/TrackingDetails";
import { AddressLines, orderLines, orderSteps, orderTenders, orderTotals, sapilPaymentNote } from "../../components/orders/orderParts";
import { SapilOrderAddOnOffer } from "../../components/orders/SapilOrderAddOnOffer";
import { OrderAddOnLinks } from "@/features/checkout/components/OrderAddOnLinks";
import { linkSlots } from "@/lib/i18n/TextWithLinks";

/** `/order-confirmation/[orderId]`: the v9 "Your order is confirmed" view from the placed order. */
export function SapilOrderConfirmationPage({ orderId }: { orderId: string }) {
  const t = useSapilCopy();
  const money = useSapilMoney();
  const date = useSapilDate();
  const locale = useShopLocale();
  // The shared wording (method names, card word) in the page's language (D142).
  const shop = useShopCopy();
  const { order, loading, polling, failedToLoad, state, paymentStatus, transfer, payOffline, details, checking, checkAgain } = useOrderConfirmation(orderId);

  if (loading) {
    return (
      <OrderStateCard
        busy
        title={
          !polling ? t("account.odLoading") : payOffline ? shop("checkout.confirmation.cashConfirming") : t("account.odConfirming")
        }
        body={polling ? t("account.odConfirmingBody") : undefined}
      />
    );
  }
  if (failedToLoad || !order || !details) {
    return (
      <OrderStateCard
        title={t("account.odLoadFailed")}
        body={t("account.odLoadFailedBody")}
        actions={
          <Button href="/" LinkComponent={SapilLink}>
            {t("account.odBackHome")}
          </Button>
        }
      />
    );
  }

  const currency = order.currency;
  const total = money(Number(order.totals.total), currency);
  const number = order.orderNumber ?? order.orderId.slice(0, 8).toUpperCase();
  // Cancelled or refunded after it was placed: the page says that, never "Your order is confirmed".
  const ended = details.ended;
  const endedDisplay = ended ? customerOrderStatusDisplay(order.customerState, shop) : null;
  const tone: OrderTone = ended
    ? orderHeroTone(customerOrderStatus(order.customerState).tone)
    : state === "success"
      ? "ok"
      : state === "failed"
        ? "failed"
        : "pending";
  const totals = orderTotals(t, money, order.totals, currency, order.taxDisplay, locale);
  const arrival = state === "success" ? orderArrivalDate(order) : null;
  const deliveryLabel = orderDeliveryLabel(order.selectedDeliveryMethod, shop, locale);
  const paymentLabel = orderPaymentText(order, shop, locale);
  const tenders = orderTenders(t, money, order.totals, currency, paymentLabel, null, order.lines.some((line) => line.cancelled));
  // What the payment method itself takes: less than the total when a gift card or points paid part.
  const charged = tenders.charged != null ? money(tenders.charged, currency) : total;

  const headline =
    endedDisplay ? (
      <Serif className="serif">{endedDisplay.headline}</Serif>
    ) : state === "failed" ? (
      <>
        {t("account.odFailedTitle")} <Serif className="serif">{t("account.odFailedAccent")}</Serif>
      </>
    ) : transfer ? (
      <>
        {details.firstName ? t("account.odThanks", { name: details.firstName }) : t("account.odThanksNoName")}
        <br />
        <Serif className="serif">{shop("orders.bankTransfer.waiting")}</Serif>
      </>
    ) : state === "pending" && payOffline ? (
      <Serif className="serif">{shop("checkout.confirmation.cashNotConfirmed")}</Serif>
    ) : state === "pending" ? (
      <>
        {t("account.odNotConfirmedTitle")} <Serif className="serif">{t("account.odNotConfirmedAccent")}</Serif>
      </>
    ) : (
      <>
        {details.firstName ? t("account.odThanks", { name: details.firstName }) : t("account.odThanksNoName")}
        <br />
        <Serif className="serif">{t("account.odConfirmed")}</Serif>
      </>
    );

  // What the payment card says under the method: a cancelled order asks for nothing more.
  const paymentNote = ended
    ? ended === "CANCELLED"
      ? null
      : endedDisplay?.label
    : sapilPaymentNote(t, shop, orderPaymentStage(order, paymentStatus), charged);

  const intro = ended
    ? // "This order was cancelled." says it all; a refund says where the money goes.
      ended === "CANCELLED"
      ? undefined
      : stoppedText(t, order.customerState)
    : state === "failed"
      ? t("account.odFailedBody")
      : transfer
        ? shop("orders.bankTransfer.thanks")
      : state === "pending"
        ? payOffline
          ? shop("checkout.confirmation.cashNotConfirmedIntro")
          : t("account.odNotConfirmedBody")
        : // "Emailed" only when the platform sends it (D140).
          details.receipt === "none"
          ? t("account.odReceiptNotEmailed")
          : details.email
            ? richText(t("account.odReceipt"), { email: <b>{details.email}</b> })
            : t("account.odReceiptNoEmail");

  return (
    <SapilOrderView
      crumbs={[
        { label: t("account.home"), href: "/" },
        details.isGuest ? { label: t("account.ordersTitle") } : { label: t("account.ordersTitle"), href: "/account/orders" },
        // An order number reads left to right in every language (V24).
        { label: <bdi dir="ltr">{number}</bdi> },
      ]}
      tone={tone}
      eyebrow={
        <>
          <span>{richText(t("account.odEyebrow"), { number: <bdi dir="ltr">{number}</bdi>, date: <bdi>{date(order.createdAt)}</bdi> })}</span>
          {order.orderNumber ? (
            <CopyValue
              value={order.orderNumber}
              // Small screens: a tappable pill on its own line under the order number.
              className="ms-[8px] max-900:ms-0 max-900:inline-flex max-900:items-center max-900:gap-[6px] max-900:h-[34px] max-900:px-[14px] max-900:rounded-full max-900:border-0 max-900:pb-0 max-900:bg-sapil-white max-900:text-sapil-ink max-900:shadow-[0_6px_16px_-12px_rgba(31,122,77,.6)]"
            />
          ) : null}
        </>
      }
      headline={headline}
      intro={intro}
      highlight={{ label: t("account.odTotalLabel"), value: total, detail: paymentLabel }}
      steps={details.showProgress && !transfer ? orderSteps(t, details.currentStep, order.customerState) : undefined}
      // Until the transfer comes the bank details are the next step, so they stand first.
      notices={
        <>
          <SapilBankTransfer transfer={transfer} />
          <OrderAddOnLinks
            order={order}
            className="bg-sapil-white rounded-[24px] py-[16px] px-[26px] mb-[20px] text-sapil-ink-2 max-900:px-[20px]"
            addedTo={t("account.addOnAddedTo", linkSlots(["order"]))}
          />
          {/* The thank-you page offer (UAE-G1467): only for a confirmed order that has not ended. */}
          <SapilOrderAddOnOffer order={order} paymentText={paymentLabel} enabled={state === "success" && !ended} />
        </>
      }
      itemsTitle={t("account.odItems", { count: details.itemCount })}
      lines={orderLines(t, money, order.lines, currency, order.promotions, locale)}
      totals={totals.rows}
      grandTotal={totals.grandTotal}
      tenders={tenders.rows}
      vatNote={totals.vatNote}
      side={
        <>
          <OrderSideCard title={t("account.odDeliveryCard")}>
            {/* Collected from a pickup point: the parcel does not go to this address. */}
            {details.shippingAddress && !order.selectedDeliveryMethod?.pickupPoint ? <AddressLines address={details.shippingAddress} locale={intlLocale(locale)} /> : null}
            <p className="mt-[10px] text-sapil-ink-2 text-[14px]">{deliveryLabel}</p>
            {arrival ? (
              <p className="mt-[4px] text-[14px] font-[700]">
                {shop("track.arrivingBy", { date: date(arrival, { weekday: "short", day: "numeric", month: "short" }) })}
              </p>
            ) : null}
          </OrderSideCard>
          <OrderSideCard title={t("account.odPaymentCard")}>
            <p>
              {paymentLabel}
              <br />
              {paymentNote ? <small className="text-[13px] text-sapil-ink-2">{paymentNote}</small> : null}
            </p>
          </OrderSideCard>
          <OrderSideCard title={t("account.odHelp")} help>
            <p>{t("account.odHelpBody")}</p>
            <div className="flex gap-[8px] flex-wrap mt-[14px]">
              {ended || transfer ? (
                details.orderHref ? (
                  <Button href={details.orderHref} LinkComponent={SapilLink} className="!h-[44px] !px-[18px] !text-[14px]">
                    {shop("track.viewFullOrder")}
                  </Button>
                ) : null
              ) : state === "failed" ? (
                <Button href={details.retryNowHref} LinkComponent={SapilLink} className="!h-[44px] !px-[18px] !text-[14px]">
                  {t("account.odRetry")}
                </Button>
              ) : state === "pending" ? (
                <>
                  <Button onClick={checkAgain} disabled={checking} className="!h-[44px] !px-[18px] !text-[14px]">
                    {checking ? t("account.odChecking") : t("account.odCheckAgain")}
                  </Button>
                  {payOffline ? null : (
                    <Button href={details.retryHref} variant="line" LinkComponent={SapilLink} className="!h-[44px] !px-[18px] !text-[14px]">
                      {t("account.odPayNow")}
                    </Button>
                  )}
                </>
              ) : details.trackHref ? (
                <Button href={details.trackHref} LinkComponent={SapilLink} className="!h-[44px] !px-[18px] !text-[14px]">
                  {t("account.odTrack")}
                </Button>
              ) : null}
              {!details.isGuest ? (
                <Button href="/account/orders" variant="line" LinkComponent={SapilLink} className="!h-[44px] !px-[18px] !text-[14px]">
                  {t("account.odAllOrders")}
                </Button>
              ) : null}
            </div>
          </OrderSideCard>
        </>
      }
      actions={
        <>
          <Button href="/products" LinkComponent={SapilLink}>
            {t("account.odContinue")}
          </Button>
          <SapilLink href="/" className={buttonClass("link")}>
            {t("account.odBackHome")}
          </SapilLink>
        </>
      }
    />
  );
}
