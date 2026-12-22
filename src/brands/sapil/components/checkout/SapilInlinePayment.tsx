"use client";

import { WalletFieldsGate } from "@/features/checkout/components/WalletFieldsGate";
import { SAPIL_PAYMENT_LOADING } from "./sapilPaymentLoading";
import { PaymentFormLoading, PaymentLoadingSpinner } from "@/features/checkout/components/PaymentFormLoading";
import { useFailureToast } from "@/components/ui/Toaster";
import { BusyRing } from "@/components/ui/BusyContent";
import { useMemo } from "react";
import {
  CheckoutElementsProvider,
  ExpressCheckoutElement,
  PaymentElement,
} from "@stripe/react-stripe-js/checkout";
import { usePaymobThreeDsModal } from "@/features/checkout/components/PaymobThreeDsModal";
import type { PaymentSurface } from "@/features/checkout/components/checkout/InlineMethodPayment";
import { submitCheckoutForm, useInlinePaymobCard } from "@/features/checkout/hooks/useInlinePaymobCard";
import { useStripeCardPayment } from "@/features/checkout/hooks/useStripeCardPayment";
import { useStripeWalletPayment } from "@/features/checkout/hooks/useStripeWalletPayment";
import { useWalletButton } from "@/features/checkout/hooks/useWalletButton";
import { useTabbyCheckoutCard } from "@/features/checkout/hooks/useTabbyCheckoutCard";
import { useStripeFormRounds, type StripeFormRounds } from "@/features/checkout/hooks/useStripeFormRounds";
import type { InlinePaymentSession } from "@/features/checkout/utils/startPayment";
import { stripeCheckoutElementsOptions } from "@/features/checkout/utils/stripeCheckoutAppearance";
import type { TabbyLang, TabbySnippetConfig } from "@/features/checkout/utils/tabby";
import { TamaraWidget } from "@/features/checkout/components/TamaraWidget";
import { tamaraFallbackText, type TamaraLang } from "@/features/checkout/utils/tamara";
import { dir as textDirection } from "@/lib/i18n/locales";
import { getStripe } from "@/lib/stripe/getStripe";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Button, buttonClass, cx } from "../../ui";
import { SapilLink } from "../commerce/shared";
import { SAPIL_PAYMOB_STYLE, SAPIL_STRIPE_LOOK } from "./paymentLook";
import {
  ErrorNote,
  SapilThreeDsModal,
  sapilStripeErrorText,
  sapilThreeDsErrorText,
} from "./paymentParts";

/*
 * The card / wallet forms and the Tabby snippet inside the checkout's payment
 * step (v9 `.pay-panel`), on the same shared hooks as Swiss Arabian's
 * `InlineMethodPayment` / `TabbyCheckoutCard`. As there, the page hides its
 * submit while Stripe's card form is selected, so that form has its own Pay
 * button (it places the order first when there is none yet); Paymob is paid
 * from the page's button (`sa-inline-pay`), wallets from their own button.
 */

const CANCEL_HREF = "/checkout/payment/cancel";
const PAYMOB_INLINE_ID = "paymob-elements-inline";

type Contact = {
  email?: string | null;
  name?: string | null;
  phone?: string | null;
  country?: string | null;
};

function Status({ children }: { children: string }) {
  return (
    <p role="status" className="text-[14px] text-sapil-ink-2">
      {children}
    </p>
  );
}

/* ------------------------------------------------------------------ Stripe */

function SapilStripeInlineCard({
  orderId,
  contact,
  payLabel,
  rounds,
}: {
  orderId: string;
  contact: Contact;
  payLabel: string;
  rounds: StripeFormRounds;
}) {
  const t = useSapilCopy();
  const pay = useStripeCardPayment({ orderId, ...contact, onNeedOrder: submitCheckoutForm, rounds });
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(pay.error ? sapilStripeErrorText(t, pay.error, { inline: true }) : null, { inline: true });

  if (pay.phase === "polling") {
    return (
      <div className="text-center py-[12px]" aria-live="polite" aria-busy="true">
        <span className="mb-[12px] flex justify-center">
          <PaymentLoadingSpinner palette={SAPIL_PAYMENT_LOADING} size="large" />
        </span>
        <p className="font-[600]">{t("checkout.paymentConfirming")}</p>
        <p className="text-[14px] text-sapil-ink-2">{t("checkout.paymentConfirmingBody")}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[14px]">
      {pay.sessionError ? (
        <ErrorNote>
          {t("checkout.inlineSessionFailed")}{" "}
          <SapilLink href={CANCEL_HREF} className="underline font-[600]">
            {t("checkout.inlineOtherMethod")}
          </SapilLink>
        </ErrorNote>
      ) : null}
      {!pay.ready && !pay.loadFailed && !pay.sessionError ? (
        <PaymentFormLoading palette={SAPIL_PAYMENT_LOADING} kind="card" label={t("checkout.cardFormLoading")} />
      ) : null}
      {pay.loadFailed ? (
        <div className="flex flex-col items-start gap-[6px]">
          <ErrorNote>{t("checkout.cardFormFailed")}</ErrorNote>
          {pay.retry ? (
            <button type="button" onClick={pay.retry} className={cx(buttonClass("link"), "!text-[13px]")}>
              {t("checkout.tryAgain")}
            </button>
          ) : null}
        </div>
      ) : null}
      <div className={pay.ready ? undefined : "min-h-[180px]"}>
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
      {pay.error ? <ErrorNote>{sapilStripeErrorText(t, pay.error, { inline: true })}</ErrorNote> : null}
      {/* The page hides its own submit while Stripe's form is selected: this places the order (if needed) and pays. */}
      <Button
        className="w-full"
        disabled={!pay.canPay}
        aria-busy={pay.phase === "confirming" || pay.updating || undefined}
        onClick={() => void pay.confirm(orderId)}
      >
        {pay.phase === "confirming" || pay.updating ? <BusyRing /> : null}
        {pay.phase === "confirming"
          ? t("checkout.cardProcessing")
          : pay.updating
            ? t("checkout.updatingTotal")
            : payLabel}
      </Button>
    </div>
  );
}

function SapilStripeInlineWallet({
  orderId,
  wallet,
  contact,
}: {
  orderId: string;
  wallet: "apple_pay" | "google_pay";
  contact: Contact;
}) {
  const t = useSapilCopy();
  const { error, pay } = useStripeWalletPayment({ orderId, ...contact });
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(error ? sapilStripeErrorText(t, error, { inline: true }) : null, { inline: true });
  const apple = wallet === "apple_pay";
  // Shared with Swiss Arabian: the button's options, and Stripe's answer whether the wallet can run.
  const { walletReady, options, onReady } = useWalletButton(wallet, 50);
  return (
    <div className="flex flex-col gap-[12px]">
      {error ? <ErrorNote>{sapilStripeErrorText(t, error, { inline: true })}</ErrorNote> : null}
      {walletReady === null ? (
        // C120: Stripe is still deciding whether the wallet can run here: its button's shape.
        <PaymentFormLoading
          palette={SAPIL_PAYMENT_LOADING}
          kind={wallet}
          buttonHeight={50}
          label={t("checkout.walletLoading", { wallet: apple ? "Apple Pay" : "Google Pay" })}
        />
      ) : null}
      <WalletFieldsGate label={t("checkout.walletFillFirst", { wallet: apple ? "Apple Pay" : "Google Pay" })}>
        <ExpressCheckoutElement
          options={options}
          onReady={onReady}
          onConfirm={(event) => {
            void pay(event);
          }}
        />
      </WalletFieldsGate>
      {walletReady === null ? null : walletReady === false ? (
        <p className="text-[13px] text-sapil-ink-2" role="status" data-wallet-unavailable>
          {t(apple ? "checkout.walletAppleUnavailable" : "checkout.walletGoogleUnavailable")}
        </p>
      ) : (
        <p className="text-[13px] text-sapil-ink-2">{t(apple ? "checkout.walletAppleNote" : "checkout.walletGoogleNote")}</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Paymob */

function SapilPaymobInline({ session }: { session: InlinePaymentSession }) {
  const t = useSapilCopy();
  const threeDs = usePaymobThreeDsModal(session.orderId, { Modal: SapilThreeDsModal });
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(threeDs.challengeErrorCode ? sapilThreeDsErrorText(t, threeDs.challengeErrorCode) : null, { inline: true });
  const { failed, ready, retry, cardMissing } = useInlinePaymobCard({
    orderId: session.orderId,
    clientSecret: session.clientSecret,
    publicKey: session.publicKey,
    elementId: PAYMOB_INLINE_ID,
    customStyle: SAPIL_PAYMOB_STYLE,
    amountUpdatedAt: session.amountUpdatedAt,
    sessionMs: session.sessionMs,
  });
  return (
    <div className="flex flex-col gap-[14px]">
      {failed ? (
        // A way on, not a dead end: try the form again, or pick another method above (tester 2026-12-12).
        <div className="flex flex-col items-start gap-[6px]">
          <ErrorNote>{t("checkout.cardFormDidNotLoad")}</ErrorNote>
          <button type="button" onClick={retry} className={cx(buttonClass("link"), "!text-[13px]")}>
            {t("checkout.tryAgain")}
          </button>
        </div>
      ) : null}
      {threeDs.challengeErrorCode ? <ErrorNote>{sapilThreeDsErrorText(t, threeDs.challengeErrorCode)}</ErrorNote> : null}
      {/* Paymob's script and card frame take a moment: the fields' shape shows at once (C104). */}
      {!ready && !failed ? <PaymentFormLoading palette={SAPIL_PAYMENT_LOADING} kind="card" label={t("checkout.cardFormLoading")} /> : null}
      <div id={PAYMOB_INLINE_ID} className={ready ? "w-full" : "h-0 w-full overflow-hidden"} />
      {cardMissing ? <ErrorNote>{t("checkout.cardErrIncomplete")}</ErrorNote> : null}
      {threeDs.overlay}
    </div>
  );
}


/** Sapil's `InlineMethodPayment`: the selected card or wallet's form in the payment step. */
export function SapilInlinePayment({
  session,
  surface = "card",
  email,
  name,
  phone,
  country,
  payLabel,
}: {
  session: InlinePaymentSession;
  surface?: PaymentSurface;
  /** The Stripe card form's own Pay button (the page hides its submit for Stripe). */
  payLabel?: string;
} & Contact) {
  const t = useSapilCopy();
  const stripeOptions = useMemo(
    () =>
      stripeCheckoutElementsOptions(
        session.clientSecret,
        { email, phoneNumber: phone, customerName: name, billingCountry: country },
        SAPIL_STRIPE_LOOK,
      ),
    [session.clientSecret, email, phone, name, country],
  );
  const contact: Contact = { email, name, phone, country };
  const stripeRounds = useStripeFormRounds(session.provider === "stripe" ? session.publishableKey : null);

  // The total changed and the card form was opened again: said once (a typed card isn't lost silently).
  const reopened = session.reopenedForNewTotal ? <Status>{t("checkout.totalChangedReenter")}</Status> : null;
  if (session.provider === "stripe" && session.publishableKey) {
    return (
      <>
      {reopened}
      {/* A new round (Try again, automatic retry) mounts a fresh provider with a freshly loaded Stripe.js. */}
      <CheckoutElementsProvider key={stripeRounds.key} stripe={getStripe(session.publishableKey)} options={stripeOptions}>
        {surface === "apple_pay" || surface === "google_pay" ? (
          <SapilStripeInlineWallet orderId={session.orderId} wallet={surface} contact={contact} />
        ) : (
          <SapilStripeInlineCard
            orderId={session.orderId}
            contact={contact}
            payLabel={payLabel ?? t("checkout.cardPayNow")}
            rounds={stripeRounds}
          />
        )}
      </CheckoutElementsProvider>
      </>
    );
  }
  if (session.provider === "paymob" && session.publicKey) {
    return (
      <>
        {reopened}
        <SapilPaymobInline session={session} />
      </>
    );
  }
  return <PaymentFormLoading palette={SAPIL_PAYMENT_LOADING} kind={surface} buttonHeight={50} label={t("checkout.cardLoadingPayment")} />;
}

/* ------------------------------------------------------------------- Tabby */

/**
 * Tabby's own snippet under the Tabby option (Tabby's wording and layout, as
 * Tabby requires); when it can't be shown, Tabby's standard sentence in v9 text.
 */
export function SapilTabbyCard({
  config,
  total,
  currency,
  lang,
}: {
  config: TabbySnippetConfig | null;
  total: number;
  currency: string;
  lang: TabbyLang;
}) {
  const { hostRef, wrapRef, fallback } = useTabbyCheckoutCard({ config, total, currency, lang });
  // On narrow phones the snippet may use the panel's own padding (the wrapper bleeds 10 px into
  // it); the hook shows Tabby's sentence instead when even that is narrower than the snippet.
  return (
    <div ref={wrapRef} className="min-w-0 max-480:-mx-[10px]" dir={textDirection(lang)}>
      {fallback != null ? (
        <p className="flex items-center gap-[10px] text-[14px] text-sapil-ink-2 max-480:px-[10px]">
          <span aria-hidden="true" className="shrink-0 rounded-[6px] bg-sapil-p-mint px-[8px] py-[2px] text-[13px] font-[700] tracking-[-.02em] text-sapil-ink">
            tabby
          </span>
          <span>{fallback}</span>
        </p>
      ) : (
        <div ref={hostRef} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Tamara */

/**
 * Tamara's own widget under the Tamara option; without a public key, or if the
 * script can't load, Tamara's pay-in-4 sentence in v9 text.
 */
export function SapilTamaraCard({
  publicKey,
  total,
  currency,
  lang,
}: {
  publicKey: string;
  total: number;
  currency: string;
  lang: TamaraLang;
}) {
  return (
    <TamaraWidget
      amount={total}
      currency={currency}
      lang={lang}
      publicKey={publicKey}
      fallback={
        <p className="flex items-center gap-[10px] text-[14px] text-sapil-ink-2" dir={textDirection(lang)}>
          <span>{tamaraFallbackText(total, currency, lang)}</span>
        </p>
      }
    />
  );
}
