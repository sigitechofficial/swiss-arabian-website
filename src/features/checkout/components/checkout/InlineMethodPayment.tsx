"use client";

import { useMemo } from "react";
import { CheckoutElementsProvider } from "@stripe/react-stripe-js/checkout";
import type { StripeCheckoutElementsSdkOptions } from "@stripe/stripe-js";
import { getStripe } from "@/lib/stripe/getStripe";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { checkoutError, checkoutNote } from "@/styles/checkoutChrome";
import type { InlinePaymentSession } from "../../utils/startPayment";
import { stripeCheckoutElementsOptions } from "../../utils/stripeCheckoutAppearance";
import { placeOrderForPayment, submitCheckoutForm, useInlinePaymobCard } from "../../hooks/useInlinePaymobCard";
import { StripeCardPaymentForm, StripeWalletPaymentForm } from "../StripeCardPaymentForm";
import { usePaymobThreeDsModal } from "../PaymobThreeDsModal";

/** Swiss Arabian's look for the Paymob Pixel card fields. */
const PAYMOB_INLINE_STYLE = {
  Font_Family: "Arial",
  Font_Size_Label: "16",
  Font_Size_Input_Fields: "16",
  Font_Size_Payment_Button: "16",
  Font_Weight_Label: 500,
  Font_Weight_Input_Fields: 400,
  Font_Weight_Payment_Button: 500,
  Color_Container: "#ffffff",
  Color_Border_Input_Fields: "#e4e0d8",
  Color_Border_Payment_Button: "#8c4435",
  Radius_Border: "8",
  Color_Disabled: "#a3978a",
  Color_Error: "#b4483f",
  Color_Primary: "#8c4435",
  Color_Input_Fields: "#ffffff",
  Text_Color_For_Label: "#241f1b",
  Text_Color_For_Payment_Button: "#ffffff",
  Text_Color_For_Input_Fields: "#241f1b",
  Color_For_Text_Placeholder: "#a3978a",
  Width_of_Container: "100%",
  Vertical_Padding: "48",
  Vertical_Spacing_between_components: "14",
  Container_Padding: "0",
};

export type PaymentSurface = "card" | "apple_pay" | "google_pay";

export function InlineMethodPayment({
  session,
  surface = "card",
  email,
  name,
  phone,
  country,
}: {
  session: InlinePaymentSession;
  surface?: PaymentSurface;
  email?: string | null;
  name?: string | null;
  phone?: string | null;
  country?: string | null;
}) {
  const stripeOptions = useMemo<StripeCheckoutElementsSdkOptions>(
    () =>
      stripeCheckoutElementsOptions(session.clientSecret, {
        email,
        phoneNumber: phone,
        customerName: name,
        billingCountry: country,
      }),
    [session.clientSecret, email, phone, name, country],
  );

  if (session.provider === "stripe" && session.publishableKey) {
    return (
      <>
      <ReopenedNote session={session} />
      <CheckoutElementsProvider stripe={getStripe(session.publishableKey)} options={stripeOptions}>
        {surface === "apple_pay" || surface === "google_pay" ? (
          <StripeWalletPaymentForm
            orderId={session.orderId}
            wallet={surface}
            email={email}
            name={name}
            phone={phone}
            country={country}
            placeOrder={placeOrderForPayment}
          />
        ) : (
          <StripeCardPaymentForm
            orderId={session.orderId}
            email={email}
            name={name}
            phone={phone}
            country={country}
            onNeedOrder={submitCheckoutForm}
          />
        )}
      </CheckoutElementsProvider>
      </>
    );
  }

  if (session.provider === "paymob" && session.publicKey) {
    return (
      <>
        <ReopenedNote session={session} />
        <PaymobDrop session={session} />
      </>
    );
  }

  return <InlineLoading />;
}

/** The total changed and the card form was opened again: said once, so a typed card isn't lost silently. */
function ReopenedNote({ session }: { session: InlinePaymentSession }) {
  const t = useShopCopy();
  return session.reopenedForNewTotal ? (
    <p className={checkoutNote} role="status">
      {t("checkout.pay.totalChangedReenter")}
    </p>
  ) : null;
}

function InlineLoading() {
  const t = useShopCopy();
  return <p className={checkoutNote}>{t("checkout.pay.loadingSecure")}</p>;
}

function PaymobDrop({ session }: { session: InlinePaymentSession }) {
  const t = useShopCopy();
  const threeDs = usePaymobThreeDsModal(session.orderId);
  const hostId = "paymob-elements-inline";
  const { failed, ready, retry } = useInlinePaymobCard({
    orderId: session.orderId,
    clientSecret: session.clientSecret,
    publicKey: session.publicKey,
    elementId: hostId,
    customStyle: PAYMOB_INLINE_STYLE,
  });

  return (
    <div className="flex flex-col gap-3">
      {failed ? (
        // A way on, not a dead end: try the form again, or pick another method above (tester 2026-12-12).
        <div className="flex flex-col items-start gap-2" role="alert">
          <p className={checkoutError}>{t("checkout.pay.cardFormDidNotLoad")}</p>
          <button type="button" className="text-label underline underline-offset-4" onClick={retry}>
            {t("tryAgain")}
          </button>
        </div>
      ) : null}
      {threeDs.challengeError ? <p className={checkoutError}>{threeDs.challengeError}</p> : null}
      {/* Paymob's script and card frame take a moment: the fields' shape shows at once (C104). */}
      {!ready && !failed ? <CardFieldsPlaceholder /> : null}
      <div id={hostId} className={ready ? undefined : "h-0 overflow-hidden"} />
      <CardSecureNote processor="Paymob" />
      {threeDs.overlay}
    </div>
  );
}

/** Card number, then expiry and CVV, then name: the shape of Paymob's form while it loads. */
function CardFieldsPlaceholder() {
  const t = useShopCopy();
  const field = "h-[3rem] rounded-[8px] bg-[length:250%_100%] bg-[linear-gradient(100deg,var(--cream-2)_30%,var(--cream)_50%,var(--cream-2)_70%)] animate-mega-shimmer motion-reduce:animate-none";
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-2">
      <span className="sr-only">{t("checkout.pay.loadingSecure")}</span>
      <span aria-hidden="true" className={field} />
      <span aria-hidden="true" className="grid grid-cols-2 gap-2">
        <span className={field} />
        <span className={field} />
      </span>
      <span aria-hidden="true" className={field} />
    </div>
  );
}

/**
 * Where the card details go. No "Save this card" box: it was not connected to anything (no saved
 * cards exist, and Paymob's own option is off), so it promised what never happened (QA-40).
 */
function CardSecureNote({ processor }: { processor: "Paymob" | "Stripe" }) {
  const t = useShopCopy();
  return (
    <p className="m-0 text-caption leading-snug text-[var(--ink-2,#5b5148)]">
      {t("checkout.pay.cardGoesTo", { processor })}
    </p>
  );
}

export function InlineWalletMarks({ apple, google }: { apple: boolean; google: boolean }) {
  if (!apple && !google) return null;
  return (
    <div className="grid grid-cols-2 gap-2">
      {apple ? <ApplePayMark /> : null}
      {google ? <GooglePayMark /> : null}
    </div>
  );
}

function ApplePayMark() {
  const t = useShopCopy();
  return (
    <div
      className="flex h-12 w-full cursor-default items-center justify-center gap-1.5 rounded-[8px] bg-black text-white"
      role="img"
      aria-label={t("checkout.pay.walletSoon", { wallet: "Apple Pay" })}
      title={t("checkout.pay.comingSoon")}
    >
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path
          fill="currentColor"
          d="M14.2 9.5c0-2.1 1.7-3.1 1.8-3.2-1-.1-1.9.6-2.4.6-.5 0-1.3-.6-2.2-.5-1.1.1-2.1.6-2.7 1.6-1.1 2-.3 4.9.8 6.5.5.8 1.2 1.7 2 1.6.8 0 1.1-.5 2.1-.5s1.3.5 2.2.5c.9 0 1.4-.8 2-1.6.6-.9.9-1.8.9-1.8s-1.7-.7-1.7-2.6zM12.6 5.2c.5-.6.8-1.4.7-2.2-.7 0-1.5.5-2 1.1-.4.5-.8 1.3-.7 2.1.8.1 1.5-.4 2-1z"
        />
      </svg>
      <span className="text-body-lg font-medium tracking-[-0.02em]">Pay</span>
    </div>
  );
}

function GooglePayMark() {
  const t = useShopCopy();
  return (
    <div
      className="flex h-12 w-full cursor-default items-center justify-center gap-2 rounded-[8px] border border-[#747775] bg-white"
      role="img"
      aria-label={t("checkout.pay.walletSoon", { wallet: "Google Pay" })}
      title={t("checkout.pay.comingSoon")}
    >
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path fill="#4285F4" d="M17.6 9.2c0-.6-.1-1.2-.2-1.8H9v3.4h4.8a4.1 4.1 0 0 1-1.8 2.7v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.5z" />
        <path fill="#34A853" d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.6-1.9.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H.9v2.3A9 9 0 0 0 9 18z" />
        <path fill="#FBBC05" d="M3.9 10.7a5.4 5.4 0 0 1 0-3.4V5H.9a9 9 0 0 0 0 8l3-2.3z" />
        <path fill="#EA4335" d="M9 3.6c1.3 0 2.5.5 3.4 1.3l2.6-2.6C13.5.9 11.4 0 9 0A9 9 0 0 0 .9 5l3 2.3C4.6 5.2 6.6 3.6 9 3.6z" />
      </svg>
      <span className="text-body-lg font-medium tracking-[-0.02em] text-[#3c4043]">Pay</span>
    </div>
  );
}
