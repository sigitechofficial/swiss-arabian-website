"use client";

import { WalletFieldsGate } from "@/features/checkout/components/WalletFieldsGate";
import { PaymentFormLoading, PaymentLoadingSpinner } from "./PaymentFormLoading";
import type { StripeFormRounds } from "../hooks/useStripeFormRounds";
import { useFailureToast } from "@/components/ui/Toaster";
import {
  ExpressCheckoutElement,
  PaymentElement,
} from "@stripe/react-stripe-js/checkout";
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
import { useWalletButton } from "../hooks/useWalletButton";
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
export function StripeCardPaymentForm({
  orderId,
  email,
  name,
  phone,
  country,
  onNeedOrder,
  rounds,
  secureNote = true,
  cancelHref = "/checkout/payment/cancel",
}: {
  orderId: string;
  email?: string | null;
  name?: string | null;
  phone?: string | null;
  country?: string | null;
  onNeedOrder?: () => void;
  /** Try again / automatic retries of this form (useStripeFormRounds). */
  rounds?: StripeFormRounds;
  /**
   * The "card details are encrypted…" line under the form. Off inside checkout's payment step,
   * which already says payments are secure (owner, 2026-12-19); on for the page of its own.
   */
  secureNote?: boolean;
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
    rounds,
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
          <span className="mb-4 flex justify-center">
            <PaymentLoadingSpinner size="large" />
          </span>
          <p className={stripePayStateTitle}>
            {t("checkout.state.confirmingTitle")}
          </p>
          <p className={checkoutNote}>{t("checkout.pay.confirmingBody")}</p>
        </div>
      ) : (
        <>
          {!ready && !loadFailed && checkoutState.type !== "error" ? (
            <PaymentFormLoading kind="card" label={t("checkout.pay.loadingCardForm")} />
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
              {pay.retry ? (
                <>
                  {" "}
                  <button type="button" className="text-label underline underline-offset-4" onClick={pay.retry}>
                    {t("tryAgain")}
                  </button>
                </>
              ) : null}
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
            aria-busy={phase === "confirming" || pay.updating || undefined}
            type="button"
            className={`${checkoutCta} ${stripePayCta}`}
            disabled={!pay.canPay}
            onClick={() => void pay.confirm(orderId)}
          >
            <span>
              <BusyLabel
                busy={phase === "confirming" || pay.updating}
                status={pay.updating ? t("checkout.summary.updatingTotal") : t("subs.checkout.processing")}
              >
                {pay.updating ? t("checkout.summary.updatingTotal") : t("checkout.confirmation.payNow")}
              </BusyLabel>
            </span>
            <b aria-hidden="true"><ForwardArrow /></b>
          </button>
        </>
      )}
      {secureNote ? (
        <p className={stripePayTrust}>
          <LockIcon />
          <span>{t("payments.secureNote")}</span>
        </p>
      ) : null}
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
}: {
  orderId: string;
  wallet: "apple_pay" | "google_pay";
  email?: string | null;
  name?: string | null;
  phone?: string | null;
  country?: string | null;
}) {
  const t = useShopCopy();
  const { error, pay } = useStripeWalletPayment({
    orderId,
    email,
    name,
    phone,
    country,
  });
  const errorMsg = error ? stripePayErrorText(error, t) : null;
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(errorMsg, { inline: true });
  const apple = wallet === "apple_pay";
  // Shared with Sapil: the button's options, and Stripe's answer whether the wallet can run here.
  const { walletReady, options, onReady } = useWalletButton(wallet, 48);

  return (
    <div className="flex flex-col gap-3">
      {errorMsg ? (
        <p className={checkoutError} role="alert">
          {errorMsg}
        </p>
      ) : null}
      {walletReady === null ? (
        // C120: Stripe is still deciding whether the wallet can run here: its button's shape.
        <PaymentFormLoading
          kind={wallet}
          label={t("checkout.pay.loadingWallet", { wallet: apple ? "Apple Pay" : "Google Pay" })}
        />
      ) : null}
      <WalletFieldsGate label={t("checkout.stripe.fillFirst", { wallet: apple ? "Apple Pay" : "Google Pay" })}>
        <ExpressCheckoutElement
          options={options}
          onReady={onReady}
          onConfirm={(event) => {
            void pay(event);
          }}
        />
      </WalletFieldsGate>
      {walletReady === null ? null : walletReady === false ? (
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
