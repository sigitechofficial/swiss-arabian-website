"use client";

import { useBagLockScope } from "@/features/cart/utils/bagLock";
import { acceptedCardsLine } from "@/features/checkout/utils/acceptedCards";
import { useFailureToast } from "@/components/ui/Toaster";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import type { MessageKey } from "@/lib/i18n/messages";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { SkeletonBlock } from "@/components/ui/Skeleton";
import { formatMoney } from "@/lib/format/money";
import { useCardPaymentSession } from "../hooks/useCardPaymentSession";
import { usePaymobCardForm, type PaymobPayError } from "../hooks/usePaymobCardForm";
import { retryNowHref } from "../utils/paymentRetryHref";
import { CheckoutSpinnerState, CheckoutStateShell } from "./CheckoutStateShell";
import { usePaymobThreeDsModal } from "./PaymobThreeDsModal";
import { OrderSummary } from "./StripePaymentFormView";
import { collectionTitle, pageTitle, stateEyebrow } from "@/styles/shopChrome";
import {
  cbox,
  cboxBody,
  cboxHead,
  cboxNum,
  checkoutCta,
  checkoutCtaInline,
  checkoutEmpty,
  checkoutError,
  checkoutForm,
  checkoutHead,
  checkoutLayout,
  checkoutLegal,
  checkoutLink,
  checkoutNote,
  stripePayBrands,
  stripePayCta,
  stripePayForm,
  stripePayHead,
  stripePayNum,
  stripePayState,
  stripePayStateTitle,
  stripePayTrust,
} from "@/styles/checkoutChrome";
import { ForwardArrow } from "@/components/ui/ForwardArrow";
import { BusyLabel } from "@/components/ui/BusyContent";

const ELEMENT_ID = "paymob-elements";

const BRAND = {
  copper: "#8c4435",
  ink: "#241f1b",
  ink2: "#5b5148",
  line: "#d9ccb4",
  danger: "#b4483f",
};

const PIXEL_STYLE = {
  Font_Family: "Arial",
  Font_Size_Label: "16",
  Font_Size_Input_Fields: "16",
  Font_Size_Payment_Button: "16",
  Font_Weight_Label: 500,
  Font_Weight_Input_Fields: 400,
  Font_Weight_Payment_Button: 500,
  Color_Container: "#ffffff",
  Color_Border_Input_Fields: BRAND.line,
  Color_Border_Payment_Button: BRAND.copper,
  Radius_Border: "8",
  Color_Disabled: "#a3978a",
  Color_Error: BRAND.danger,
  Color_Primary: BRAND.copper,
  Color_Input_Fields: "#ffffff",
  Text_Color_For_Label: BRAND.ink,
  Text_Color_For_Payment_Button: "#ffffff",
  Text_Color_For_Input_Fields: BRAND.ink,
  Color_For_Text_Placeholder: "#a3978a",
  Width_of_Container: "100%",
  // Pixel treats this as the input height in pixels. The SDK default is 40.
  Vertical_Padding: "48",
  Vertical_Spacing_between_components: "14",
  Container_Padding: "0",
};

const ERROR_TEXT: Record<PaymobPayError, MessageKey> = {
  timeout: "checkout.paymob.error.timeout",
  declined: "checkout.paymob.error.declined",
  unconfirmed: "checkout.paymob.error.unconfirmed",
};

function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="M5.5 7V5a2.5 2.5 0 015 0v2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function PaymobPaymentFormView() {
  useBagLockScope();
  const t = useShopCopy();
  const session = useCardPaymentSession("paymob");
  const { hydrated, orderId, clientSecret, alreadyPaid } = session;
  const publicKey = session.providerKey;
  const threeDs = usePaymobThreeDsModal(orderId);
  const card = usePaymobCardForm({
    orderId,
    clientSecret,
    publicKey,
    enabled: !alreadyPaid,
    elementId: ELEMENT_ID,
    customStyle: PIXEL_STYLE,
  });
  const { sdkFailed, phase, needsRetry } = card;
  const errorMsg = card.error ? t(ERROR_TEXT[card.error]) : null;
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(errorMsg, { inline: true });
  useFailureToast(threeDs.challengeError, { inline: true });

  if (!hydrated || alreadyPaid) {
    return (
      <CheckoutStateShell current={t("checkout.state.payment")}>
        <CheckoutSpinnerState title={t("checkout.pay.loadingSecure")} />
      </CheckoutStateShell>
    );
  }

  if (!clientSecret || !publicKey || !orderId) {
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

  const total = session.order
    ? formatMoney(Number(session.order.totals.amountPayable ?? session.order.totals.total), session.order.currency)
    : null;

  return (
    <CheckoutStateShell current={t("checkout.state.payment")} trail={[{ href: "/cart", label: t("nav.bag") }]}>
      {/* The site's breadcrumb (Home / Bag / Payment) above, as on every page: no second step line. */}
      <header className={checkoutHead}>
        <h1 className={pageTitle}>{t("checkout.state.payment")}</h1>
      </header>

      <div className={checkoutLayout}>
        <div className={`${checkoutForm} ${stripePayForm}`}>
          <section className={cbox} aria-labelledby="card-payment-heading">
            <div className={`${cboxHead} ${stripePayHead}`}>
              <span className={`${cboxNum} ${stripePayNum}`}>
                <LockIcon />
              </span>
              <h2 id="card-payment-heading">{t("checkout.paymob.title")}</h2>
              {/* D218: the cards the order's method takes in its market, as set in the admin. */}
              {acceptedCardsLine(session.order?.selectedPaymentMethod, " · ") ? (
                <span className={stripePayBrands}>
                  {acceptedCardsLine(session.order?.selectedPaymentMethod, " · ")}
                </span>
              ) : null}
            </div>
            <div className={cboxBody}>
              {phase === "polling" ? (
                <div className={stripePayState} aria-live="polite" aria-busy="true">
                  <SkeletonBlock className="mx-auto mb-5 h-1 w-40 rounded-full" />
                  <p className={stripePayStateTitle}>{t("checkout.state.confirmingTitle")}</p>
                  <p className={checkoutNote}>{t("checkout.pay.confirmingBody")}</p>
                </div>
              ) : (
                <>
                  {threeDs.challengeError ? (
                    <p className={checkoutError} role="alert">
                      {threeDs.challengeError}
                    </p>
                  ) : null}
                  {sdkFailed ? (
                    <p className={checkoutError} role="alert">
                      <TextWithLinks
                        text={t("checkout.pay.formFailed", linkSlots(["other"]))}
                        links={{
                          other: (
                            <LocaleLink className={checkoutLink} href="/checkout/payment/cancel">
                              {t("checkout.pay.otherWay")}
                            </LocaleLink>
                          ),
                        }}
                      />
                    </p>
                  ) : null}
                  <div id={ELEMENT_ID} className="w-full" />
                  {errorMsg ? (
                    <p className={checkoutError} role="alert">
                      {errorMsg}
                      {needsRetry ? (
                        <>
                          {" "}
                          <LocaleLink className={checkoutLink} href="/checkout/payment/cancel">
                            {t("checkout.paymob.newAttempt")}
                          </LocaleLink>
                        </>
                      ) : null}
                    </p>
                  ) : null}
                  <button
                    aria-busy={Boolean(phase === "confirming") || undefined}
                    type="button"
                    className={`${checkoutCta} ${stripePayCta}`}
                    disabled={!card.canPay}
                    onClick={card.pay}
                  >
                    <span>
                      <BusyLabel busy={Boolean(phase === "confirming")} status={t("subs.checkout.processing")}>{total
                          ? t("checkout.pay.payAmount", { amount: total })
                          : t("checkout.confirmation.payNow")}</BusyLabel>
                    </span>
                    <b aria-hidden="true"><ForwardArrow /></b>
                  </button>
                  <p className={stripePayTrust}>
                    <LockIcon />
                    <span>{t("payments.secureNote")}</span>
                  </p>
                </>
              )}
            </div>
          </section>
          <p className={checkoutLegal}>
            <TextWithLinks
              text={t("checkout.pay.changedMind", linkSlots(["cancel"]))}
              links={{ cancel: <LocaleLink href="/checkout/payment/cancel">{t("checkout.pay.cancelPayment")}</LocaleLink> }}
            />
          </p>
        </div>

        <OrderSummary order={session.order} loading={session.orderLoading} />
      </div>
      {threeDs.overlay}
    </CheckoutStateShell>
  );
}
