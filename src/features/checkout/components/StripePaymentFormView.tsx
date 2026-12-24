"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import { useBagLockScope } from "@/features/cart/utils/bagLock";
import { acceptedCardsLine } from "@/features/checkout/utils/acceptedCards";
import { TaxSummaryRow } from "@/features/cart/components/TaxSummaryRow";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { CheckoutElementsProvider, useCheckoutElements } from "@stripe/react-stripe-js/checkout";
import { stripeSessionPayable } from "@/lib/stripe/sessionPayable";
import { SkeletonLine } from "@/components/ui/Skeleton";
import { showsDistinctSize } from "@/features/cart/utils/showsDistinctSize";
import { formatMoney } from "@/lib/format/money";
import type { OrderResponse } from "../types/checkout";
import { useCardPaymentSession } from "../hooks/useCardPaymentSession";
import { useStripePromise, useStripeSessionOptions } from "../hooks/useStripeSessionOptions";
import { retryNowHref } from "../utils/paymentRetryHref";
import { CheckoutSpinnerState, CheckoutStateShell } from "./CheckoutStateShell";
import { collectionTitle, pageTitle, stateEyebrow } from "@/styles/shopChrome";
import {
  cbox,
  cboxBody,
  cboxHead,
  cboxNum,
  checkoutCta,
  checkoutCtaInline,
  checkoutEmpty,
  checkoutForm,
  checkoutHead,
  checkoutLayout,
  checkoutLegal,
  checkoutLines,
  checkoutSummary,
  checkoutTotals,
  checkoutTotalsLine,
  coline,
  colineBody,
  colineMedia,
  colineMeta,
  colineName,
  colinePrice,
  colineTop,
  stripePayBrands,
  stripePayForm,
  stripePayHead,
  stripePayNum,
  stripePayOrderNo,
  stripePayState,
  stripePaySummary,
  stripePaySummaryState,
} from "@/styles/checkoutChrome";
import { StripeCardPaymentForm, StripePayLockIcon } from "./StripeCardPaymentForm";
import { ForwardArrow } from "@/components/ui/ForwardArrow";
import { SizedImage } from "@/components/ui/SizedImage";

export function OrderSummary({
  order,
  loading,
  payable,
}: {
  order: OrderResponse | undefined;
  loading: boolean;
  payable?: { amount: number; currency: string } | null;
}) {
  const t = useShopCopy();
  if (loading) {
    return (
      <aside className={`${checkoutSummary} ${stripePaySummary}`} aria-label={t("orders.summary")} aria-busy="true">
        <h2>{t("subs.checkout.yourOrder")}</h2>
        <div className={`${stripePayState} ${stripePaySummaryState}`}>
          <div className="flex w-full flex-col gap-3">
            <SkeletonLine />
            <SkeletonLine className="w-2/3" />
            <SkeletonLine className="w-1/2" />
          </div>
        </div>
      </aside>
    );
  }
  if (!order) return null;

  const { totals, currency } = order;
  const shipping = Number(totals.shipping);

  return (
    <aside className={`${checkoutSummary} ${stripePaySummary}`} aria-label={t("orders.summary")}>
      <h2>{t("subs.checkout.yourOrder")}</h2>
      {order.orderNumber ? (
        <p className={stripePayOrderNo}>
          {t("account.orderLabel")} <span dir="ltr">{order.orderNumber}</span>
        </p>
      ) : null}
      <div className={checkoutLines}>
        {order.lines.map((line) => {
          const qty = Number.parseInt(line.quantity, 10) || 1;
          const title = line.productName ?? line.sku;
          const thumb = line.imageUrl?.startsWith("http") ? line.imageUrl : null;
          return (
            <article className={coline} key={line.orderLineId}>
              <div className={colineMedia}>
                {thumb ? (
                  <SizedImage
                    width={76}
                    src={thumb}
                    alt=""
                    onError={(e) => {
                      e.currentTarget.style.visibility = "hidden";
                    }}
                  />
                ) : null}
                <b>{qty}</b>
              </div>
              <div className={colineBody}>
                <div className={colineTop}>
                  <h3 className={colineName}>{titleWords(title)}</h3>
                  <p className={colinePrice} dir="ltr">
                    {formatMoney(Number(line.lineTotal), line.currencyCode || currency)}
                  </p>
                </div>
                {showsDistinctSize(title, line.variantName ?? undefined) ? (
                  <p className={colineMeta}>{line.variantName}</p>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
      <dl className={checkoutTotals}>
        <div>
          <dt>{t("orders.subtotal")}</dt>
          <dd dir="ltr">{formatMoney(Number(totals.subtotal), currency)}</dd>
        </div>
        {Number(totals.discount) > 0 ? (
          <div>
            <dt>{t("orders.discount")}</dt>
            <dd dir="ltr">−{formatMoney(Number(totals.discount), currency)}</dd>
          </div>
        ) : null}
        <div>
          <dt>{t("orders.shipping")}</dt>
          <dd dir="ltr">{shipping > 0 ? formatMoney(shipping, currency) : t("orders.free")}</dd>
        </div>
        <TaxSummaryRow display={order.taxDisplay} amount={totals.tax} currency={currency} />
        <div className={checkoutTotalsLine}>
          <dt>{t("orders.total")}</dt>
          <dd dir="ltr">
            {formatMoney(payable?.amount ?? Number(totals.total), payable?.currency ?? currency)}
          </dd>
        </div>
      </dl>
    </aside>
  );
}

function StripeCheckoutLayout({
  orderId,
  order,
  loading,
}: {
  orderId: string;
  order: OrderResponse | undefined;
  loading: boolean;
}) {
  const t = useShopCopy();
  const checkoutState = useCheckoutElements();
  const payable = checkoutState.type === "success" ? stripeSessionPayable(checkoutState.checkout) : null;

  return (
    <div className={checkoutLayout}>
      <div className={`${checkoutForm} ${stripePayForm}`}>
        <section className={cbox} aria-labelledby="card-payment-heading">
          <div className={`${cboxHead} ${stripePayHead}`}>
            <span className={`${cboxNum} ${stripePayNum}`}>
              <StripePayLockIcon />
            </span>
            <h2 id="card-payment-heading">{t("checkout.pay.card")}</h2>
            {/* D218: the cards the order's method takes in its market, as set in the admin. */}
            {acceptedCardsLine(order?.selectedPaymentMethod, " · ") ? (
              <span className={stripePayBrands}>
                {acceptedCardsLine(order?.selectedPaymentMethod, " · ")}
              </span>
            ) : null}
          </div>
          <div className={cboxBody}>
            <StripeCardPaymentForm
              orderId={orderId}
              email={order?.customer?.email}
              name={order?.customer?.fullName ?? order?.addresses?.find((a) => a.addressType === "SHIPPING")?.fullName}
              phone={typeof order?.metadata?.customerPhone === "string" ? order.metadata.customerPhone : null}
              country={order?.addresses?.find((a) => a.addressType === "SHIPPING")?.countryCode}
            />
          </div>
        </section>
        <p className={checkoutLegal}>
          <TextWithLinks
            text={t("checkout.pay.changedMind", linkSlots(["cancel"]))}
            links={{ cancel: <LocaleLink href="/checkout/payment/cancel">{t("checkout.pay.cancelPayment")}</LocaleLink> }}
          />
        </p>
      </div>
      <OrderSummary order={order} loading={loading} payable={payable} />
    </div>
  );
}

export function StripePaymentFormView() {
  useBagLockScope();
  const t = useShopCopy();
  const session = useCardPaymentSession("stripe");
  const { hydrated, orderId, clientSecret, alreadyPaid } = session;
  const publishableKey = session.providerKey;
  const stripePromise = useStripePromise(publishableKey);
  const options = useStripeSessionOptions(clientSecret, session.order);

  if (!hydrated || alreadyPaid) {
    return (
      <CheckoutStateShell current={t("checkout.state.payment")}>
        <CheckoutSpinnerState title={t("checkout.pay.loadingSecure")} />
      </CheckoutStateShell>
    );
  }

  if (!clientSecret || !orderId || !stripePromise || !options) {
    return (
      <CheckoutStateShell current={t("checkout.state.payment")}>
        <section className={checkoutEmpty}>
          <p className={stateEyebrow}>{t("checkout.state.payment")}</p>
          <h1 className={collectionTitle}>{t("checkout.pay.sessionExpired")}</h1>
          <p>{t("checkout.pay.sessionExpiredBody")}</p>
          <LocaleLink className={`${checkoutCta} ${checkoutCtaInline}`} href={retryNowHref(orderId)}>
            <span>{t("checkout.state.retryPayment")}</span>
            <b aria-hidden="true"><ForwardArrow /></b>
          </LocaleLink>
        </section>
      </CheckoutStateShell>
    );
  }

  return (
    <CheckoutStateShell current={t("checkout.state.payment")} trail={[{ href: "/cart", label: t("nav.bag") }]}>
      {/* The site's breadcrumb (Home / Bag / Payment) above, as on every page: no second step line. */}
      <header className={checkoutHead}>
        <h1 className={pageTitle}>{t("checkout.state.payment")}</h1>
      </header>

      <CheckoutElementsProvider stripe={stripePromise} options={options}>
        <StripeCheckoutLayout orderId={orderId} order={session.order} loading={session.orderLoading} />
      </CheckoutElementsProvider>
    </CheckoutStateShell>
  );
}
