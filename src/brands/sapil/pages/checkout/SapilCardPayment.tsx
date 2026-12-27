"use client";

import { useBagLockScope } from "@/features/cart/utils/bagLock";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useFailureToast } from "@/components/ui/Toaster";
import type { ReactNode } from "react";
import { CheckoutElementsProvider, PaymentElement } from "@stripe/react-stripe-js/checkout";
import { stripeSessionPayable } from "@/lib/stripe/sessionPayable";
import type { OrderResponse } from "@/features/checkout/types/checkout";
import { orderLineAmount } from "@/features/orders/components/OrderLineOffers";
import { useCardPaymentSession } from "@/features/checkout/hooks/useCardPaymentSession";
import { usePaymobCardForm, type PaymobPayError } from "@/features/checkout/hooks/usePaymobCardForm";
import { useStripeCardPayment, type StripePayError } from "@/features/checkout/hooks/useStripeCardPayment";
import { useStripePromise, useStripeSessionOptions } from "@/features/checkout/hooks/useStripeSessionOptions";
import { usePaymobThreeDsModal } from "@/features/checkout/components/PaymobThreeDsModal";
import { distinctSize } from "@/features/cart/utils/distinctSize";
import { useSapilCopy, type SapilTranslator } from "../../i18n/SapilCopy";
import { acceptedCardsLine } from "@/features/checkout/utils/acceptedCards";
import { paymentPageTotals } from "@/features/checkout/utils/paymentPageTotals";
import { payableDiffers } from "@/features/promotions/utils/moneySummaryRows";
import { retryNowHref } from "@/features/checkout/utils/paymentRetryHref";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { Button, Eyebrow, Serif } from "../../ui";
import type { SapilLinkProps } from "../../ui/shared";
import { OrderSummary, type SummaryLine, type SummaryTotalRow } from "../../components/checkout/CheckoutParts";
import { toSapilSummaryRows } from "../../components/checkout/summaryRows";
import { orderRows } from "../../components/orders/orderParts";
import { SapilLink, useSapilMoney, useSapilMoneyParts } from "../../components/commerce/shared";
import { SAPIL_PAYMOB_STYLE, SAPIL_STRIPE_LOOK } from "../../components/checkout/paymentLook";
import {
  ErrorNote,
  LockIcon,
  SapilThreeDsModal,
  sapilStripeErrorText,
  sapilThreeDsErrorText,
} from "../../components/checkout/paymentParts";
import { SapilCheckoutSpinner, SapilCheckoutStateShell } from "./SapilPaymentScreens";

/*
 * `/checkout/payment/stripe` and `/checkout/payment/paymob` in v9 style. The
 * provider logic is shared (useCardPaymentSession, useStripeCardPayment,
 * usePaymobCardForm); this file is only Sapil's look and wording.
 */

const CANCEL_HREF = "/checkout/payment/cancel";

const PAYMOB_ELEMENT_ID = "paymob-elements";

function paymobErrorText(t: SapilTranslator, error: PaymobPayError): string {
  if (error === "timeout") return t("checkout.cardErrTimeout");
  if (error === "declined") return t("checkout.cardErrDeclinedRetry");
  return t("checkout.cardErrUnconfirmed");
}

function stripeErrorText(t: SapilTranslator, error: StripePayError): string {
  return sapilStripeErrorText(t, error);
}

/** Order lines carry no product address: the name is plain text. */
function LineName({ children, className }: SapilLinkProps) {
  return <span className={className}>{children}</span>;
}

/** The order being paid, in the checkout's summary card. */
function PaidOrderSummary({ order, payable }: { order: OrderResponse | undefined; payable?: { amount: number; currency: string } | null }) {
  const t = useSapilCopy();
  const money = useSapilMoney();
  const moneyParts = useSapilMoneyParts();
  const locale = useShopLocale();
  if (!order) return null;
  const currency = order.currency;
  const lines: SummaryLine[] = order.lines.map((line) => {
    const name = line.productName ?? line.sku;
    return {
      key: line.orderLineId,
      name,
      href: "/products",
      imageSrc: line.imageUrl?.startsWith("http") ? line.imageUrl : undefined,
      quantity: Number.parseInt(line.quantity, 10) || 1,
      meta: distinctSize(name, line.variantName) ?? undefined,
      price: money(orderLineAmount(order.promotions, line, currency), line.currencyCode || currency),
    };
  });
  // The one rule for every summary: a gift card, points or store credit is named, and what is left to pay.
  const { totals, otherCurrency } = paymentPageTotals(order.totals, currency, payable);
  const summary = toSapilSummaryRows(orderRows(totals, order.taxDisplay), { surface: "checkout", t, money, currency, locale });
  const total = Number(totals.total);
  const partPaid = payableDiffers(total, totals.amountPayable != null ? Number(totals.amountPayable) : null);
  const rows: SummaryTotalRow[] = otherCurrency
    ? [...summary.rows, { key: "order-total", label: t("checkout.total"), value: money(summary.grand ?? total, currency) }]
    : summary.rows;
  const grand = otherCurrency
    ? moneyParts(otherCurrency.amount, otherCurrency.currency)
    : moneyParts(summary.grand ?? total, currency);
  return (
    <OrderSummary
      open
      lines={lines}
      rows={rows}
      grand={{ label: partPaid || otherCurrency ? t("checkout.toPay") : t("checkout.total"), currency: grand.currency, amount: grand.amount }}
      vatNote={summary.taxIncludedNote}
      trust={[]}
      LinkComponent={LineName}
    />
  );
}

/** Page frame: heading, the card box (form slot), the cancel note, and the order beside it. */
function CardPaymentLayout({
  order,
  brands,
  secured,
  summary,
  children,
}: {
  order: OrderResponse | undefined;
  brands: string;
  secured: string;
  summary: ReactNode;
  children: ReactNode;
}) {
  const t = useSapilCopy();
  return (
    <div className="grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-[56px] items-start max-900:grid-cols-[minmax(0,1fr)] max-900:gap-[24px]">
      <div className="min-w-0">
        <Eyebrow>{t("checkout.payment")}</Eyebrow>
        <h1 className="!font-[400] !leading-[1.05] mt-[10px]">
          {t("checkout.cardPayTitle")} <Serif>{t("checkout.cardPayAccent")}</Serif>
        </h1>
        <p className="mt-[10px] text-sapil-ink-2">
          {order?.orderNumber ? t("checkout.cardPayLeadNumber", { number: order.orderNumber }) : t("checkout.cardPayLead")}
        </p>
        <section aria-labelledby="card-payment-heading" className="mt-[24px] rounded-[20px] border border-sapil-line p-[24px] max-600:p-[16px]">
          <div className="flex items-center gap-[10px] flex-wrap mb-[18px]">
            <span className="grid place-items-center w-[32px] h-[32px] rounded-full bg-sapil-accent-soft text-sapil-accent">
              <LockIcon />
            </span>
            <h2 id="card-payment-heading" className="!font-sapil-sans !font-[700] !text-[18px] !tracking-[-.01em]">
              {t("checkout.cardDetails")}
            </h2>
            {brands ? (
              <span className="ms-auto text-[13px] text-sapil-muted">{t("checkout.cardBrandsAccepted", { brands })}</span>
            ) : null}
          </div>
          <div className="flex flex-col gap-[14px]">{children}</div>
          <p className="mt-[16px] flex items-start gap-[8px] text-[13px] text-sapil-muted">
            <LockIcon />
            <span>{secured}</span>
          </p>
        </section>
        <p className="mt-[16px] text-[14px] text-sapil-ink-2">
          {t("checkout.cardChangedMind")}{" "}
          <SapilLink href={CANCEL_HREF} className="underline font-[600]">
            {t("checkout.cardCancel")}
          </SapilLink>
        </p>
      </div>
      {summary}
    </div>
  );
}

function Confirming() {
  const t = useSapilCopy();
  return (
    <div className="text-center py-[24px]" aria-live="polite" aria-busy="true">
      <span aria-hidden="true" className="block mx-auto mb-[14px] w-[32px] h-[32px] rounded-full border-[3px] border-sapil-line border-t-sapil-accent motion-safe:animate-spin" />
      <p className="font-[600]">{t("checkout.paymentConfirming")}</p>
      <p className="text-[14px] text-sapil-ink-2">{t("checkout.paymentConfirmingBody")}</p>
    </div>
  );
}

function ExpiredSession() {
  const t = useSapilCopy();
  return (
    <section className="text-center py-[16px] max-w-[620px] mx-auto">
      <Eyebrow>{t("checkout.payment")}</Eyebrow>
      <h1 className="!font-[400] !leading-[1.05] mt-[12px]">
        {t("checkout.cardExpiredTitle")} <Serif>{t("checkout.cardExpiredAccent")}</Serif>
      </h1>
      <p className="mt-[14px] text-[16px] text-sapil-ink-2">{t("checkout.cardExpiredBody")}</p>
      <div className="mt-[26px] flex flex-wrap justify-center gap-[12px]">
        <Button href={retryNowHref()} LinkComponent={SapilLink}>
          {t("checkout.payRetry")}
        </Button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Stripe */

function SapilStripeForm({ orderId, order }: { orderId: string; order: OrderResponse | undefined }) {
  const t = useSapilCopy();
  const shop = useShopCopy();
  const shipping = order?.addresses?.find((a) => a.addressType === "SHIPPING");
  const pay = useStripeCardPayment({
    orderId,
    email: order?.customer?.email,
    name: order?.customer?.fullName ?? shipping?.fullName,
    phone: typeof order?.metadata?.customerPhone === "string" ? order.metadata.customerPhone : null,
    country: shipping?.countryCode,
  });
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(pay.error ? stripeErrorText(t, pay.error) : null, { inline: true });
  const payable = pay.checkoutState.type === "success" ? stripeSessionPayable(pay.checkoutState.checkout) : null;
  const money = useSapilMoney();
  const busy = pay.phase === "confirming";

  return (
    <CardPaymentLayout
      order={order}
      brands={acceptedCardsLine(order?.selectedPaymentMethod, shop("checkout.pay.cardSeparator"))}
      secured={t("checkout.paymentNote")}
      summary={<PaidOrderSummary order={order} payable={payable} />}
    >
      {pay.sessionError ? (
        <ErrorNote>
          {stripeErrorText(t, pay.sessionError)}{" "}
          <SapilLink href={CANCEL_HREF} className="underline font-[600]">
            {t("checkout.payOtherMethod")}
          </SapilLink>
        </ErrorNote>
      ) : null}
      {pay.phase === "polling" ? (
        <Confirming />
      ) : (
        <>
          {!pay.ready && !pay.loadFailed && !pay.sessionError ? (
            <p role="status" className="text-[14px] text-sapil-muted">
              {t("checkout.cardFormLoading")}
            </p>
          ) : null}
          {pay.loadFailed && !pay.sessionError ? (
            <ErrorNote>
              {t("checkout.cardFormFailed")}{" "}
              <SapilLink href={CANCEL_HREF} className="underline font-[600]">
                {t("checkout.payOtherMethod")}
              </SapilLink>
            </ErrorNote>
          ) : null}
          <div className={pay.ready ? undefined : "min-h-[220px]"}>
            <PaymentElement
              options={{
                layout: { type: "accordion", defaultCollapsed: false, radios: "always", spacedAccordionItems: true },
                paymentMethodOrder: ["card"],
                wallets: { applePay: "never", googlePay: "never", link: "never" },
                fields: { billingDetails: { name: "never", email: "never", phone: "never", address: "never" } },
              }}
              onReady={pay.onReady}
              onChange={pay.onChange}
              onLoadError={pay.onLoadError}
            />
          </div>
          {pay.error ? <ErrorNote>{stripeErrorText(t, pay.error)}</ErrorNote> : null}
          <Button className="w-full" disabled={!pay.canPay} aria-busy={busy || undefined} onClick={() => void pay.confirm(orderId)}>
            {busy
              ? t("checkout.cardProcessing")
              : payable
                ? t("checkout.payAmount", { amount: money(payable.amount, payable.currency) })
                : t("checkout.cardPayNow")}
          </Button>
        </>
      )}
    </CardPaymentLayout>
  );
}

export function SapilStripePaymentForm() {
  useBagLockScope();
  const t = useSapilCopy();
  const session = useCardPaymentSession("stripe");
  const stripePromise = useStripePromise(session.providerKey);
  const options = useStripeSessionOptions(session.clientSecret, session.order, SAPIL_STRIPE_LOOK);

  let body: ReactNode;
  if (!session.hydrated || session.alreadyPaid) {
    body = <SapilCheckoutSpinner eyebrow={t("checkout.payment")} title={t("checkout.cardLoadingPayment")} />;
  } else if (session.expired || !session.orderId || !stripePromise || !options) {
    body = <ExpiredSession />;
  } else {
    body = (
      <CheckoutElementsProvider stripe={stripePromise} options={options}>
        <SapilStripeForm orderId={session.orderId} order={session.order} />
      </CheckoutElementsProvider>
    );
  }
  return <SapilCheckoutStateShell>{body}</SapilCheckoutStateShell>;
}

/* ------------------------------------------------------------------ Paymob */

export function SapilPaymobPaymentForm() {
  useBagLockScope();
  const t = useSapilCopy();
  const shop = useShopCopy();
  const money = useSapilMoney();
  const session = useCardPaymentSession("paymob");
  const threeDs = usePaymobThreeDsModal(session.orderId, { Modal: SapilThreeDsModal });
  const card = usePaymobCardForm({
    orderId: session.orderId,
    clientSecret: session.clientSecret,
    publicKey: session.providerKey,
    enabled: !session.alreadyPaid,
    elementId: PAYMOB_ELEMENT_ID,
    customStyle: SAPIL_PAYMOB_STYLE,
  });
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(card.error ? paymobErrorText(t, card.error) : null, { inline: true });
  useFailureToast(threeDs.challengeErrorCode ? sapilThreeDsErrorText(t, threeDs.challengeErrorCode) : null, { inline: true });

  let body: ReactNode;
  if (!session.hydrated || session.alreadyPaid) {
    body = <SapilCheckoutSpinner eyebrow={t("checkout.payment")} title={t("checkout.cardLoadingPayment")} />;
  } else if (session.expired) {
    body = <ExpiredSession />;
  } else {
    const order = session.order;
    const total = order ? money(Number(order.totals.amountPayable ?? order.totals.total), order.currency) : null;
    const busy = card.phase === "confirming";
    body = (
      <>
        <CardPaymentLayout
          order={order}
          brands={acceptedCardsLine(order?.selectedPaymentMethod, shop("checkout.pay.cardSeparator"))}
          secured={t("checkout.paymentNote")}
          summary={<PaidOrderSummary order={order} />}
        >
          {card.phase === "polling" ? (
            <Confirming />
          ) : (
            <>
              {threeDs.challengeErrorCode ? <ErrorNote>{sapilThreeDsErrorText(t, threeDs.challengeErrorCode)}</ErrorNote> : null}
              {card.sdkFailed ? (
                <ErrorNote>
                  {t("checkout.cardFormFailed")}{" "}
                  <SapilLink href={CANCEL_HREF} className="underline font-[600]">
                    {t("checkout.payOtherMethod")}
                  </SapilLink>
                </ErrorNote>
              ) : null}
              <div id={PAYMOB_ELEMENT_ID} className="w-full" />
              {card.error ? (
                <ErrorNote>
                  {paymobErrorText(t, card.error)}
                  {card.needsRetry ? (
                    <>
                      {" "}
                      <SapilLink href={CANCEL_HREF} className="underline font-[600]">
                        {t("checkout.cardStartNew")}
                      </SapilLink>
                    </>
                  ) : null}
                </ErrorNote>
              ) : null}
              <Button className="w-full" disabled={!card.canPay} aria-busy={busy || undefined} onClick={card.pay}>
                {busy ? t("checkout.cardProcessing") : total ? t("checkout.payAmount", { amount: total }) : t("checkout.cardPayNow")}
              </Button>
            </>
          )}
        </CardPaymentLayout>
        {threeDs.overlay}
      </>
    );
  }
  return <SapilCheckoutStateShell>{body}</SapilCheckoutStateShell>;
}
