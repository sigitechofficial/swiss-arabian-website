"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { OrderMoneyRows } from "@/features/orders/components/OrderMoneyRows";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { intlLocale } from "@/lib/i18n/locales";
import type { MessageKey } from "@/lib/i18n/messages";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useEffect, useState } from "react";
import { PackageSearch } from "lucide-react";
import { formatMoney } from "@/lib/format/money";
import { hasOrderLoyaltySection, OrderRewardNote } from "@/features/loyalty/components/OrderRewardNote";
import { useOrderReward } from "@/features/loyalty/hooks/useOrderReward";
import { ocTitle, ocEm, ocEyebrow } from "@/styles/shopChrome";
import {
  checkoutCta,
  checkoutCtaGhost,
  checkoutCtaInline,
  checkoutEmpty,
  checkoutLink,
  checkoutNote,
  checkoutTotals,
  checkoutTotalsLine,
  ocActions,
  ocAddress,
  ocAddressName,
  ocAddressSame,
  ocBadge,
  ocBadgeFailed,
  ocBadgeMark,
  ocBadgePending,
  ocBadgeRing,
  ocBadgeSuccess,
  ocBody,
  ocCard,
  ocCardCount,
  ocHero,
  ocHeroIntro,
  ocLine,
  ocLineBody,
  ocLineDiscount,
  ocLineMedia,
  ocLineName,
  ocLinePrice,
  ocLineSub,
  ocLines,
  ocMeta,
  ocMetaNumber,
  ocMethods,
  ocStack,
  ocStep,
  ocStepDot,
  ocStepHint,
  ocStepLabel,
  ocSteps,
} from "@/styles/checkoutChrome";
import { BankTransferDetails } from "@/features/orders/components/BankTransferDetails";
import { HistoricalGiftNote } from "@/features/orders/components/HistoricalGiftNote";
import { OrderGiftPrice, OrderLineOffers, OrderLinePrice, orderLineAmount } from "@/features/orders/components/OrderLineOffers";
import { distinctSize } from "@/features/cart/utils/distinctSize";
import {
  ORDER_PROGRESS_STEP_KEYS,
  formatOrderDate,
  customerOrderStatusDisplay,
  orderProgressStepStates,
  stoppedOrderMessage,
  type OrderProgressStepName,
  orderArrivalDate,
} from "@/features/orders/utils/orderStatus";
import type { OrderAddressSummary } from "../types/checkout";
import { useOrderConfirmation, type EndedOrderKind, type OrderPaymentState } from "../hooks/useOrderConfirmation";
import { orderDeliveryLabel } from "../utils/methodLabels";
import { orderPaymentText } from "@/features/orders/utils/paidWithText";
import { orderPaymentStage, orderPaymentStageText } from "@/features/orders/utils/orderPaymentStage";
import { CheckoutSpinnerState, CheckoutStateShell } from "./CheckoutStateShell";
import { OrderAddOnOffer } from "./OrderAddOnOffer";
import { OrderAddOnLinks } from "./OrderAddOnLinks";
import { EM_SLOT, EmphasisCopy } from "./EmphasisCopy";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { SizedImage } from "@/components/ui/SizedImage";

type PaymentState = OrderPaymentState;

/** Under each step; under Confirmed stands what is true of the payment (`orderPaymentStageText`). */
const STEP_HINTS: Record<Exclude<OrderProgressStepName, "Confirmed">, MessageKey> = {
  Placed: "checkout.confirmation.step.placed",
  Preparing: "checkout.confirmation.step.preparing",
  Shipped: "checkout.confirmation.step.shipped",
  Delivered: "checkout.confirmation.step.delivered",
};

/** The hero's mark for an order that was cancelled or refunded. */
const ENDED_BADGE: Record<EndedOrderKind, PaymentState> = {
  CANCELLED: "failed",
  REFUND_PENDING: "pending",
  REFUNDED: "success",
};

/** The country's name in the page's language. */
function countryName(code: string | null, locale: string): string | null {
  if (!code) return null;
  try {
    return new Intl.DisplayNames([intlLocale(locale)], { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

function StatusBadge({ state }: { state: PaymentState }) {
  return (
    <span
      className={`${ocBadge} ${state === "success" ? ocBadgeSuccess : state === "failed" ? ocBadgeFailed : ocBadgePending}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 52 52" fill="none">
        <circle className={ocBadgeRing} cx="26" cy="26" r="24" />
        {state === "success" ? (
          <path className={ocBadgeMark} d="M15 27l7.5 7.5L37 19" />
        ) : state === "failed" ? (
          <path className={ocBadgeMark} d="M18 18l16 16M34 18L18 34" />
        ) : (
          <path className={ocBadgeMark} d="M26 14v12l8 5" />
        )}
      </svg>
    </span>
  );
}

/**
 * The order number, copied when clicked (owner, 2026-12-29: no separate COPY pill). The number is shown as stored,
 * left to right; "Copied" shows beside it for a moment and is read out.
 */
function CopyableNumber({ value }: { value: string }) {
  const t = useShopCopy();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(id);
  }, [copied]);

  return (
    <>
      <button
        type="button"
        dir="ltr"
        className="cursor-pointer border-0 bg-transparent p-0 text-inherit [font:inherit] tracking-[0.02em] whitespace-nowrap underline decoration-dotted decoration-1 underline-offset-4 hover:text-copper focus-visible:text-copper"
        title={t("checkout.confirmation.copyNumber")}
        aria-label={`${value}. ${t("checkout.confirmation.copyNumber")}`}
        onClick={() => {
          void navigator.clipboard?.writeText(value).then(() => setCopied(true));
        }}
      >
        {value}
      </button>
      <span role="status" className="text-caption font-normal text-copper">
        {copied ? t("checkout.confirmation.copied") : null}
      </span>
    </>
  );
}

function AddressBlock({ title, address }: { title: string; address: OrderAddressSummary }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const cityLine = [address.city, countryName(address.countryCode, locale)]
    .filter(Boolean)
    .join(t("checkout.confirmation.listSeparator"));
  return (
    <div className={ocAddress}>
      <h3>{title}</h3>
      <address>
        {address.fullName ? <span className={ocAddressName}>{address.fullName}</span> : null}
        {address.address1 ? <span>{address.address1}</span> : null}
        {cityLine ? <span>{cityLine}</span> : null}
      </address>
    </div>
  );
}

export function OrderConfirmationView({ orderId }: { orderId: string }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const { orderQuery, polling, state, paymentStatus, transfer, payOffline, details, checking, checkAgain } = useOrderConfirmation(orderId);
  // Frozen order snapshot — never the last cart estimate.
  const orderReward = useOrderReward(orderId);

  if (orderQuery.isPending || polling) {
    return (
      <CheckoutStateShell current={t("checkout.confirmation.crumb")}>
        <CheckoutSpinnerState
          eyebrow={polling ? t("checkout.state.payment") : undefined}
          title={
            polling
              ? t(payOffline ? "checkout.confirmation.cashConfirming" : "checkout.state.confirmingTitle")
              : t("checkout.confirmation.loading")
          }
          body={polling ? t("checkout.state.confirmingBody") : undefined}
        />
      </CheckoutStateShell>
    );
  }

  const order = orderQuery.data;
  if (orderQuery.isError || !order) {
    return (
      <CheckoutStateShell current={t("checkout.confirmation.crumb")}>
        <section className={checkoutEmpty}>
          <span className={`${ocBadge} mx-auto text-copper`} aria-hidden="true">
            <PackageSearch strokeWidth={1.5} />
          </span>
          <h1 className={ocTitle}>{t("checkout.confirmation.loadFailed")}</h1>
          <p>{t("checkout.confirmation.loadFailedBody")}</p>
          <LocaleLink className={`${checkoutCta} ${checkoutCtaInline}`} href="/">
            <span>{t("checkout.state.returnHome")}</span>
          </LocaleLink>
        </section>
      </CheckoutStateShell>
    );
  }

  const {
    shippingAddress,
    billingAddress,
    billingSameAsShipping,
    firstName,
    email,
    receipt,
    isGuest,
    retryHref,
    retryNowHref,
    trackHref,
    itemCount,
    currentStep,
    showProgress,
    ended,
    orderHref,
  } = details!;
  const endedDisplay = ended ? customerOrderStatusDisplay(order.customerState, t) : null;
  const arrival = state === "success" ? orderArrivalDate(order) : null;
  const currency = order.currency;
  const totals = order.totals;
  const stage = orderPaymentStage(order, paymentStatus);
  const stageText = orderPaymentStageText(order, stage, t, locale, (amount) => formatMoney(amount, currency));

  return (
    <CheckoutStateShell current={t("checkout.confirmation.crumb")}>
      {/* With an offer open, laptops show it beside the thank-you, in the first view (owner, 2026-12-29);
          tablets and phones show it right under it. */}
      <div className="min-[1024px]:has-[[data-testid=order-add-on]]:mx-auto min-[1024px]:has-[[data-testid=order-add-on]]:grid min-[1024px]:has-[[data-testid=order-add-on]]:max-w-[1040px] min-[1024px]:has-[[data-testid=order-add-on]]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-[1024px]:has-[[data-testid=order-add-on]]:items-start min-[1024px]:has-[[data-testid=order-add-on]]:gap-8 min-[1024px]:has-[[data-testid=order-add-on]]:[&_dl]:grid-cols-2 min-[1024px]:has-[[data-testid=order-add-on]]:[&_dl>div:nth-child(3)]:border-s-0 min-[1024px]:has-[[data-testid=order-add-on]]:[&_dl>div:nth-child(n+3)]:border-t min-[1024px]:has-[[data-testid=order-add-on]]:[&_[data-oc-actions]]:max-w-none min-[1024px]:has-[[data-testid=order-add-on]]:mb-6">
      <section className={ocHero} aria-labelledby="order-heading">
        <StatusBadge state={ended ? ENDED_BADGE[ended] : state} />
        <p className={ocEyebrow}>
          {endedDisplay
            ? endedDisplay.label
            : state === "success"
              ? // What happened, not a vague "confirmed": the money is taken, or the order is placed to pay at the door.
                stage === "atDoor"
                ? t("checkout.confirmation.placedCod")
                : stageText
              : state === "failed"
                ? t("checkout.state.unsuccessful")
                : transfer
                  ? t("orders.bankTransfer.waiting")
                  : t(payOffline ? "checkout.confirmation.cashNotConfirmed" : "checkout.confirmation.notConfirmed")}
        </p>
        <h1 className={ended === "CANCELLED" ? `${ocTitle} mb-6!` : ocTitle} id="order-heading">
          {endedDisplay ? (
            endedDisplay.headline
          ) : state === "failed" ? (
            <EmphasisCopy text={t("checkout.state.failedTitle", EM_SLOT)} em={t("checkout.state.failedEm")} className={ocEm} />
          ) : firstName ? (
            <EmphasisCopy text={t("checkout.confirmation.thanksName", EM_SLOT)} em={firstName} className={ocEm} />
          ) : (
            <EmphasisCopy text={t("checkout.confirmation.thanks", EM_SLOT)} em={t("checkout.confirmation.thanksEm")} className={ocEm} />
          )}
        </h1>
        {/* "This order was cancelled." says it all; a refund says where the money goes. */}
        {ended === "CANCELLED" ? null : (
          <p className={ocHeroIntro}>
            {ended ? (
              stoppedOrderMessage(order.customerState, t)
            ) : state === "success" ? (
              <>
                {t("checkout.confirmation.preparing")}{" "}
                {/* "Emailed" only when the platform sends it (D140). */}
                {receipt === "emailed" && email ? (
                  <TextWithLinks
                    text={t("checkout.confirmation.emailSent", linkSlots(["email"]))}
                    links={{ email: <strong>{email}</strong> }}
                  />
                ) : receipt === "none" ? (
                  t("checkout.confirmation.receiptNotEmailed")
                ) : (
                  t("checkout.confirmation.inboxSent")
                )}
              </>
            ) : state === "failed" ? (
              t("checkout.confirmation.failedIntro")
            ) : transfer ? (
              t("orders.bankTransfer.thanks")
            ) : (
              t(payOffline ? "checkout.confirmation.cashNotConfirmedIntro" : "checkout.confirmation.notConfirmedIntro")
            )}
          </p>
        )}

        <dl className={ocMeta}>
          {order.orderNumber ? (
            <div>
              <dt>{t("checkout.confirmation.number")}</dt>
              <dd className={ocMetaNumber}>
                <CopyableNumber value={order.orderNumber} />
              </dd>
            </div>
          ) : null}
          <div>
            <dt>{t("checkout.confirmation.date")}</dt>
            <dd>{formatOrderDate(order.createdAt, { timeZone, locale })}</dd>
          </div>
          <div>
            <dt>{t("orders.total")}</dt>
            <dd dir="ltr">{formatMoney(Number(totals.total), currency)}</dd>
          </div>
          <div>
            <dt>{t("orders.payment")}</dt>
            <dd>{orderPaymentText(order, t, locale)}</dd>
          </div>
        </dl>

        <div className={ocActions} data-oc-actions="">
          {transfer && !ended ? (
            // The next step is to send the money: straight to the bank details.
            <>
              <a className={checkoutCta} href="#bank-transfer">
                <span>{t("orders.bankTransfer.title")}</span>
              </a>
              {orderHref ? (
                <LocaleLink className={checkoutCtaGhost} href={orderHref}>
                  <span>{t("track.viewFullOrder")}</span>
                </LocaleLink>
              ) : null}
            </>
          ) : ended || state === "success" ? (
            <>
              <LocaleLink className={checkoutCta} href="/products">
                <span>{t("track.continueShopping")}</span>
              </LocaleLink>
              {ended ? (
                orderHref ? (
                  <LocaleLink className={checkoutCtaGhost} href={orderHref}>
                    <span>{t("track.viewFullOrder")}</span>
                  </LocaleLink>
                ) : null
              ) : trackHref ? (
                <LocaleLink className={checkoutCtaGhost} href={trackHref}>
                  <span>{t("track.trackOrder")}</span>
                </LocaleLink>
              ) : null}
            </>
          ) : state === "failed" ? (
            <>
              <LocaleLink className={checkoutCta} href={retryNowHref}>
                <span>{t("checkout.state.retryPayment")}</span>
              </LocaleLink>
              <LocaleLink className={checkoutCtaGhost} href="/products">
                <span>{t("track.continueShopping")}</span>
              </LocaleLink>
            </>
          ) : (
            <>
              <button
                type="button"
                className={checkoutCta}
                disabled={checking}
                onClick={checkAgain}
              >
                <span>{checking ? t("checkout.confirmation.checking") : t("checkout.confirmation.checkAgain")}</span>
              </button>
              {payOffline ? null : (
                <LocaleLink className={checkoutCtaGhost} href={retryHref}>
                  <span>{t("checkout.confirmation.payNow")}</span>
                </LocaleLink>
              )}
            </>
          )}
        </div>
        <OrderAddOnLinks
          order={order}
          className={`${checkoutNote} mt-4`}
          addedTo={t("checkout.addOn.addedTo", linkSlots(["order"]))}
        />
        {!isGuest ? (
          <LocaleLink className={`${checkoutLink} mt-4`} href="/account/orders">
            {t("checkout.confirmation.allOrders")}
          </LocaleLink>
        ) : null}
      </section>
        {/* The thank-you page offer (UAE-G1467): only for a confirmed order that has not ended. */}
        <div className="mb-5 empty:hidden min-[1024px]:mt-6 min-[1024px]:mb-0">
          <OrderAddOnOffer order={order} paymentText={orderPaymentText(order, t, locale)} enabled={state === "success" && !ended} />
        </div>
      </div>

      <div className={ocBody}>
        <div className={ocStack}>
          {transfer ? (
            <section className={`${ocCard} scroll-mt-[calc(var(--site-header-h,9.25rem)+12px)]`} id="bank-transfer" aria-labelledby="bank-transfer-title">
              <h2 id="bank-transfer-title">{t("orders.bankTransfer.title")}</h2>
              <BankTransferDetails transfer={transfer} />
            </section>
          ) : null}

          {showProgress ? (
            <section className={ocCard} aria-labelledby="order-progress">
              <h2 id="order-progress">{t("checkout.confirmation.next")}</h2>
              <ol className={ocSteps}>
                {orderProgressStepStates(currentStep).map(({ step, state: status }, index) => {
                  const label = ORDER_PROGRESS_STEP_KEYS[index];
                  return (
                    <li
                      key={step}
                      className={ocStep}
                      data-status={status}
                      aria-current={status === "current" ? "step" : undefined}
                    >
                      <span className={ocStepDot} aria-hidden="true" />
                      <span className={ocStepLabel}>{label ? t(label) : step}</span>
                      <span className={ocStepHint}>{step === "Confirmed" ? stageText : t(STEP_HINTS[step])}</span>
                    </li>
                  );
                })}
              </ol>
            </section>
          ) : null}

          <section className={ocCard} aria-labelledby="order-items">
            <h2 id="order-items">
              {t("checkout.confirmation.items")} <span className={ocCardCount}>({itemCount})</span>
            </h2>
            <ul className={ocLines} role="list">
              {order.lines.map((line) => {
                const name = line.productName ?? line.sku;
                const qty = Number.parseInt(line.quantity, 10) || 1;
                const variant = distinctSize(name, line.variantName);
                const thumb = line.imageUrl?.startsWith("http") ? line.imageUrl : null;
                return (
                  <li className={ocLine} key={line.orderLineId}>
                    <span className={ocLineMedia}>
                      {thumb ? (
                        <SizedImage
                          width={56}
                          src={thumb}
                          alt=""
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <span aria-hidden="true">{name.charAt(0)}</span>
                      )}
                    </span>
                    <span className={ocLineBody}>
                      <span className={ocLineName}>{titleWords(name)}</span>
                      <span className={ocLineSub}>
                        {[line.cancelled ? t("orders.line.cancelled") : null, line.isGift ? t("checkout.confirmation.freeGift") : null, variant, t("checkout.confirmation.qty", { qty })]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      {/* What the bag showed with the product: bundle pill and offer tags (the bag's own pieces). */}
                      <OrderLineOffers promotions={order.promotions} line={line} currency={currency} locale={locale} />
                    </span>
                    {line.cancelled ? (
                      <span className={`${ocLinePrice} text-sa-muted line-through`}>
                        {line.isGift ? t("orders.free") : formatMoney(orderLineAmount(order.promotions, line, currency), line.currencyCode || currency)}
                      </span>
                    ) : line.isGift ? (
                      <OrderGiftPrice line={line} currency={currency} className={ocLinePrice} />
                    ) : (
                      <OrderLinePrice promotions={order.promotions} line={line} currency={currency} className={ocLinePrice} />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <aside className={ocStack}>
          <section className={ocCard} aria-labelledby="order-summary">
            <h2 id="order-summary">{t("orders.summary")}</h2>
            <dl className={checkoutTotals}>
              {/* The one rule for every money summary (UAE-G1079). Gift card and reward points
                  are tenders, not discounts: the total stays, and the payment method's row says
                  what it collected (a AED 216 order paid AED 200 by gift card is not AED 216 charged). */}
              <OrderMoneyRows
                totals={totals}
                taxDisplay={order.taxDisplay}
                currency={currency}
                paymentLabel={orderPaymentText(order, t, locale)}
                hasCancelledItems={order.lines.some((line) => line.cancelled)}
                totalClassName={checkoutTotalsLine}
                beforeTotal={<HistoricalGiftNote snapshot={order.promotions} lines={order.lines} currency={currency} className={ocLineDiscount} />}
              />
            </dl>
          </section>

          {hasOrderLoyaltySection(orderReward) ? (
            <div className={ocCard}>
              <OrderRewardNote reward={orderReward} />
            </div>
          ) : null}

          <section className={ocCard} aria-labelledby="order-delivery">
            <h2 id="order-delivery">{t("checkout.confirmation.deliveryPayment")}</h2>
            {shippingAddress ? <AddressBlock title={t(order.selectedDeliveryMethod?.pickupPoint ? "orders.yourAddress" : "shipTo")} address={shippingAddress} /> : null}
            {billingAddress ? (
              billingSameAsShipping ? (
                <div className={ocAddress}>
                  <h3>{t("checkout.confirmation.billTo")}</h3>
                  <p className={ocAddressSame}>{t("checkout.confirmation.sameAsShipping")}</p>
                </div>
              ) : (
                <AddressBlock title={t("checkout.confirmation.billTo")} address={billingAddress} />
              )
            ) : null}
            <dl className={ocMethods}>
              <div>
                <dt>{t("orders.delivery")}</dt>
                <dd>{orderDeliveryLabel(order.selectedDeliveryMethod, t, locale)}</dd>
              </div>
              {arrival ? (
                <div>
                  <dt>{t("track.estimated")}</dt>
                  <dd>{t("track.byDate", { date: formatOrderDate(arrival, { timeZone, locale }) })}</dd>
                </div>
              ) : null}
              <div>
                <dt>{t("orders.payment")}</dt>
                <dd>{orderPaymentText(order, t, locale)}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </CheckoutStateShell>
  );
}
