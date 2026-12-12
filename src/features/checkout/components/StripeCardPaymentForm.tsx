"use client";

import { useState, useEffect } from "react";
import { useFailureToast } from "@/components/ui/Toaster";
import {
  ExpressCheckoutElement,
  PaymentElement,
} from "@stripe/react-stripe-js/checkout";
import { SkeletonBlock } from "@/components/ui/Skeleton";
import {
  checkoutCta,
  checkoutError,
  checkoutLink,
  checkoutNote,
  stripePayCta,
  stripePayElementLoading,
  stripePayState,
  stripePayStateTitle,
  stripePayTrust,
} from "@/styles/checkoutChrome";
import { usePathname } from "next/navigation";
import { localizeHref } from "@/lib/i18n/localePath";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  stripePayErrorText,
  useStripeCardPayment,
} from "../hooks/useStripeCardPayment";
import { useStripeWalletPayment } from "../hooks/useStripeWalletPayment";
import { ForwardArrow } from "@/components/ui/ForwardArrow";
import { BusyLabel } from "@/components/ui/BusyContent";

function LockIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="7"
        width="10"
        height="7"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M5.5 7V5a2.5 2.5 0 015 0v2"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Same Stripe Payment Element as `/checkout/payment/stripe`:
 * accordion, wallets, Pay now, then confirmation.
 */

/** How long Stripe gets to say whether the wallet can run here. */
export const WALLET_READY_LIMIT_MS = 6000;
export function StripeCardPaymentForm({
  orderId,
  email,
  name,
  phone,
  country,
  onNeedOrder,
  cancelHref = "/checkout/payment/cancel",
}: {
  orderId: string;
  email?: string | null;
  name?: string | null;
  phone?: string | null;
  country?: string | null;
  onNeedOrder?: () => void;
  cancelHref?: string;
}) {
  const t = useShopCopy();
  const pay = useStripeCardPayment({
    orderId,
    email,
    name,
    phone,
    country,
    onNeedOrder,
  });
  const { checkoutState, ready, loadFailed, phase } = pay;
  const errorMsg = pay.error ? stripePayErrorText(pay.error, t) : null;
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(errorMsg, { inline: true });
  const cancelLink = localizeHref(cancelHref, usePathname() || "/");

  return (
    <div className="flex flex-col gap-3">
      {checkoutState.type === "error" ? (
        <p className={checkoutError} role="alert">
          {pay.sessionError ? stripePayErrorText(pay.sessionError, t) : null}{" "}
          <a className={checkoutLink} href={cancelLink}>
            {t("checkout.pay.otherWay")}
          </a>
        </p>
      ) : null}

      {phase === "polling" ? (
        <div className={stripePayState} aria-live="polite" aria-busy="true">
          <SkeletonBlock className="mx-auto mb-5 h-1 w-40 rounded-full" />
          <p className={stripePayStateTitle}>
            {t("checkout.state.confirmingTitle")}
          </p>
          <p className={checkoutNote}>{t("checkout.pay.confirmingBody")}</p>
        </div>
      ) : (
        <>
          {!ready && !loadFailed && checkoutState.type !== "error" ? (
            <div className={stripePayState} role="status" aria-live="polite">
              <SkeletonBlock className="mx-auto mb-5 h-1 w-40 rounded-full" />
              <p className={checkoutNote}>
                {t("checkout.pay.loadingCardForm")}
              </p>
            </div>
          ) : null}

          {loadFailed ? (
            <p className={checkoutError} role="alert">
              <TextWithLinks
                text={t("checkout.pay.formFailed", linkSlots(["other"]))}
                links={{
                  other: (
                    <a className={checkoutLink} href={cancelLink}>
                      {t("checkout.pay.otherWay")}
                    </a>
                  ),
                }}
              />
            </p>
          ) : null}

          <div className={ready ? undefined : stripePayElementLoading}>
            <PaymentElement
              options={{
                layout: {
                  type: "accordion",
                  defaultCollapsed: false,
                  radios: "always",
                  spacedAccordionItems: true,
                },
                paymentMethodOrder: ["card"],
                wallets: {
                  applePay: "never",
                  googlePay: "never",
                  link: "never",
                },
                fields: {
                  billingDetails: {
                    name: "never",
                    email: "never",
                    phone: "never",
                    address: "never",
                  },
                },
              }}
              onReady={pay.onReady}
              onChange={pay.onChange}
              onLoadError={pay.onLoadError}
            />
          </div>

          {errorMsg ? (
            <p className={checkoutError} role="alert">
              {errorMsg}
            </p>
          ) : null}
          <button
            aria-busy={Boolean(phase === "confirming") || undefined}
            type="button"
            className={`${checkoutCta} ${stripePayCta}`}
            disabled={!pay.canPay}
            onClick={() => void pay.confirm(orderId)}
          >
            <span>
              <BusyLabel busy={Boolean(phase === "confirming")} status={t("subs.checkout.processing")}>{t("checkout.confirmation.payNow")}</BusyLabel>
            </span>
            <b aria-hidden="true"><ForwardArrow /></b>
          </button>
        </>
      )}
      <p className={stripePayTrust}>
        <LockIcon />
        <span>{t("checkout.stripe.secured")}</span>
      </p>
    </div>
  );
}

export function StripeWalletPaymentForm({
  orderId,
  wallet,
  email,
  name,
  phone,
  country,
  onNeedOrder,
}: {
  orderId: string;
  wallet: "apple_pay" | "google_pay";
  email?: string | null;
  name?: string | null;
  phone?: string | null;
  country?: string | null;
  onNeedOrder?: () => void;
}) {
  const t = useShopCopy();
  const { error, pay } = useStripeWalletPayment({
    orderId,
    email,
    name,
    phone,
    country,
    onNeedOrder,
  });
  const errorMsg = error ? stripePayErrorText(error, t) : null;
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(errorMsg, { inline: true });
  const apple = wallet === "apple_pay";
  // Stripe draws no button when the wallet can't run here (no Apple Pay in this browser, no card in
  // Google Pay, or this web address not registered with Stripe). Say so, instead of a blank space.
  const [walletReady, setWalletReady] = useState<boolean | null>(null);
  // Stripe may never report back when no wallet can run here (Azure dev QA-3: no button and no
  // message, the shopper was stuck). Past the limit the panel says the wallet isn't available.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setWalletReady((ready) => (ready === null ? false : ready));
    }, WALLET_READY_LIMIT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col gap-3">
      {errorMsg ? (
        <p className={checkoutError} role="alert">
          {errorMsg}
        </p>
      ) : null}
      <ExpressCheckoutElement
        options={{
          buttonHeight: 48,
          buttonType: { applePay: "plain", googlePay: "plain" },
          buttonTheme: { applePay: "black", googlePay: "white" },
          layout: { maxColumns: 1, maxRows: 1, overflow: "never" },
          paymentMethodOrder: apple ? ["apple_pay"] : ["google_pay"],
          paymentMethods: {
            applePay: apple ? "always" : "never",
            googlePay: apple ? "never" : "always",
            link: "never",
            paypal: "never",
            amazonPay: "never",
          },
        }}
        onReady={(event) => {
          const available = event.availablePaymentMethods;
          setWalletReady(
            Boolean(apple ? available?.applePay : available?.googlePay),
          );
        }}
        onConfirm={(event) => {
          void pay(event);
        }}
      />
      {walletReady === false ? (
        <p className={checkoutError} role="status" data-wallet-unavailable>
          {apple
            ? t("checkout.stripe.appleUnavailable")
            : t("checkout.stripe.googleUnavailable")}
        </p>
      ) : (
        <p className="m-0 text-label leading-snug text-[var(--ink-2,#5b5148)]">
          {apple
            ? t("checkout.stripe.appleHint")
            : t("checkout.stripe.googleHint")}
        </p>
      )}
    </div>
  );
}

export function StripePayLockIcon() {
  return <LockIcon />;
}
