"use client";

import { ConsentItem } from "./SubscriptionConsentItem";
import { linkSlots } from "@/lib/i18n/TextWithLinks";
import type { PaymentMethodAgreement } from "../types/subscription.types";
import { useEmailLinkAnchor } from "../hooks/useEmailLinkAnchor";
import { useEffect, useMemo, useRef, useState } from "react";
import { useOptionalMarket } from "@/providers/MarketProvider";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { getStripe } from "@/lib/stripe/getStripe";
import { toastFailure, toastSuccess } from "@/components/ui/Toaster";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import { accountPanel, accountPanelBody, accountPrimaryCta } from "@/styles/accountChrome";
import {
  confirmSubscriptionPaymentMethod,
  startSubscriptionPaymentMethod,
} from "../api/subscription.api";
import type { SubscriptionPaymentMethod } from "../types/subscription.types";
import {
  buildSetupSessionBody,
  CARD_SETUP_COPY,
  classifySetupConfirmation,
  needsNoCardForm,
  publishableKeyOf,
  websiteSupportsProvider,
} from "../utils/cardSetup";
import { cardFailureNotice } from "../utils/cardFailure";
import { clearGatewayReturn, gatewayReturnUrl, goToGatewayPage, readGatewayReturn } from "../utils/gatewayPage";
import {
  cardSchemeName,
  maskedCardLast4,
  paymentMethodErrorMessage,
  paymentMethodStatusLabel,
} from "../utils/subscriptionManagement";
import { BusyLabel } from "@/components/ui/BusyContent";
import { nameInLanguage } from "@/lib/i18n/nameByLanguage";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";


type Session = {
  instrumentId: string;
  clientSecret: string;
  publishableKey: string;
};

type Props = {
  subscriptionId: string;
  zoneCode: string;
  paymentMethod?: SubscriptionPaymentMethod | null;
  canReplace: boolean;
  /** The agreement the new card is authorised under (the customer's own). */
  agreement: PaymentMethodAgreement | null;
  returnPath: string;
  onSaved: () => Promise<void>;
  embedded?: boolean;
  nextChargeLabel?: string | null;
};

function ReplacementCardForm({
  returnPath,
  busy,
  firstCard,
  onConfirm,
  onMessage,
}: {
  returnPath: string;
  busy: boolean;
  /** No card yet (D49): saving adds one, it replaces nothing. */
  firstCard: boolean;
  onConfirm: () => Promise<void>;
  onMessage: (message: string) => void;
}) {
  const t = useShopCopy();
  const stripe = useStripe();
  const elements = useElements();
  // U89: the card's country starts as the market's (Stripe would guess it from the visitor's network).
  const countryCode = useOptionalMarket()?.catalogContext?.countryCode?.trim().toUpperCase() || null;
  const submitting = useRef(false);
  const [saving, setSaving] = useState(false);
  // U90: Stripe's form takes a few seconds to appear; say so instead of an empty space.
  const [formReady, setFormReady] = useState(false);

  async function confirm() {
    if (!stripe || !elements || submitting.current || busy) return;
    submitting.current = true;
    setSaving(true);
    try {
      // Elements was created with this setup's client secret, so it is not passed again: Stripe
      // refuses both together (an IntegrationError, which read as "check your connection").
      const result = await stripe.confirmSetup({
        elements,
        redirect: "if_required",
        confirmParams: { return_url: `${window.location.origin}${returnPath}` },
      });
      if (result.error) {
        // Same rule as the checkout: our words in a toast, a line here only when the card
        // field doesn't already show the reason (U110).
        const notice = cardFailureNotice(result.error, "cardSave");
        if (notice) {
          toastFailure(t(notice.message), { inline: notice.inline });
          if (notice.inline) onMessage(t(notice.message));
        }
        return;
      }
      const phase = classifySetupConfirmation(result);
      if (phase !== "webhook_pending") {
        onMessage(t(CARD_SETUP_COPY[phase]));
        return;
      }
      await onConfirm();
    } catch (err) {
      const message = paymentMethodErrorMessage(err, t);
      toastFailure(message, { inline: true });
      onMessage(message);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 flex flex-col gap-3">
      {formReady ? null : <p className="m-0 text-body-sm text-[#6E5A50]" role="status">{t("subs.card.formLoading")}</p>}
      <PaymentElement
        options={countryCode ? { defaultValues: { billingDetails: { address: { country: countryCode } } } } : undefined}
        onReady={() => setFormReady(true)}
      />
      <button
        aria-busy={Boolean(saving) || undefined}
        type="button"
        className={`${accountPrimaryCta} max-[599px]:w-full disabled:opacity-60`}
        disabled={!stripe || !elements || saving || busy}
        onClick={() => void confirm()}
      >
        <BusyLabel busy={Boolean(saving)} status={t("subs.card.saving")}>{firstCard ? t("subs.card.saveFirst") : t("subs.card.saveReplacement")}</BusyLabel>
      </button>
    </div>
  );
}

export function SubscriptionPaymentMethodSection({
  subscriptionId,
  zoneCode,
  paymentMethod,
  canReplace,
  agreement,
  returnPath,
  onSaved,
  embedded = false,
  nextChargeLabel = null,
}: Props) {
  const t = useShopCopy();
  // D170: the card saved on a gateway's own page, when the gateway just sent the shopper back here.
  const [returnedCardId] = useState(() => gatewayReturnCard(subscriptionId));
  const [open, setOpen] = useState(Boolean(returnedCardId));
  // F66: the emails' "Update your card" (#payment-method) opens the card change here, in view.
  const anchorRef = useRef<HTMLDivElement>(null);
  useEmailLinkAnchor("payment-method", canReplace, () => setOpen(true), anchorRef);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(Boolean(returnedCardId));
  const [session, setSession] = useState<Session | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const last4 = maskedCardLast4(paymentMethod?.last4);
  const locale = useShopLocale();
  const stripePromise = useMemo(
    () => (session ? getStripe(session.publishableKey) : null),
    [session],
  );

  async function start() {
    if (!agreement) return;
    const body = buildSetupSessionBody({
      zoneCode,
      consentTextVersion: agreement.version,
      consentTextHash: agreement.textHash,
      recurringUseAccepted: accepted,
    });
    if (!body || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      // D170: a gateway that saves cards on its own page sends the shopper back here; the card it
      // saves is confirmed on the way back (it is created before the page opens, so its id is known
      // only after this call: the gateway gets this page, and the id rides along on the return).
      const created = await startSubscriptionPaymentMethod(subscriptionId, {
        ...body,
        returnUrl: gatewayReturnUrl("card"),
      });
      if (created.customerPaymentStep === "REDIRECT") {
        if (!created.instrumentId || !created.redirectUrl) {
          setMessage(t(CARD_SETUP_COPY.unavailable));
          return;
        }
        rememberGatewayCard(subscriptionId, created.instrumentId);
        if (!goToGatewayPage(created.redirectUrl)) {
          forgetGatewayCard(subscriptionId);
          setMessage(t(CARD_SETUP_COPY.unavailable));
        }
        return;
      }
      // The market's provider and key, as the backend returned them.
      const publishableKey = publishableKeyOf(created.publishableKey);
      // The provider verified the card on the server (test payment): nothing to fill in.
      if (needsNoCardForm(created) && created.instrumentId) {
        await saveReplacement(created.instrumentId);
        return;
      }
      if (!websiteSupportsProvider(created.providerCode)) {
        setMessage(t("subs.payment.providerUnavailable"));
        return;
      }
      if (!created.instrumentId || !created.clientSecret || !publishableKey) {
        setMessage(t(CARD_SETUP_COPY.unavailable));
        return;
      }
      setSession({
        instrumentId: created.instrumentId,
        clientSecret: created.clientSecret,
        publishableKey,
      });
    } catch (err) {
      setMessage(paymentMethodErrorMessage(err, t));
    } finally {
      setBusy(false);
    }
  }

  // D170: back from the gateway's own page: the server reads the card from the gateway (the
  // browser's return is never the result) and puts it on the subscription.
  const gatewayReturn = useRef(false);
  useEffect(() => {
    if (gatewayReturn.current || !returnedCardId) return;
    gatewayReturn.current = true;
    clearGatewayReturn();
    void saveReplacement(returnedCardId)
      .catch((err: unknown) => setMessage(paymentMethodErrorMessage(err, t)))
      .finally(() => setBusy(false));
    // Once, on the page the gateway sent the shopper back to.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** The server reads the verified card and puts it on the subscription. */
  async function saveReplacement(instrumentId: string) {
    await confirmSubscriptionPaymentMethod(subscriptionId, { zoneCode, instrumentId });
    await onSaved();
    setSession(null);
    setOpen(false);
    setAccepted(false);
    toastSuccess(t("subs.toast.cardReplaced"));
  }

  async function confirmReplacement() {
    if (!session) return;
    setBusy(true);
    setMessage(null);
    try {
      await saveReplacement(session.instrumentId);
    } catch (err) {
      setMessage(paymentMethodErrorMessage(err, t));
    } finally {
      setBusy(false);
    }
  }

  // D201: named as every page names it ("Apple Pay · Visa •••• 4242") when the backend says so.
  const cardName =
    nameInLanguage(paymentMethod?.labels ?? null, locale, null) ||
    `${cardSchemeName(paymentMethod?.brand) ?? t("subs.card.card")}${last4 ? ` · ${last4}` : ""}`;
  // Expiry and state, without the card's name (U103: the embedded block names it in its title).
  const cardDetail = paymentMethod
    ? [
        paymentMethod.expiryMonth && paymentMethod.expiryYear
          ? t("subs.card.expires", { expiry: `${paymentMethod.expiryMonth}/${paymentMethod.expiryYear}` })
          : null,
        paymentMethodStatusLabel(paymentMethod.status, t),
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
  const cardSummary = paymentMethod ? (
    <p className="m-0 text-body-sm">
      <bdi>{cardName}</bdi> · {cardDetail}
    </p>
  ) : (
    <p className="m-0 text-body-sm">{t("subs.card.none")}</p>
  );
  const changeButton = canReplace && !open && !session ? (
    <button
      type="button"
      aria-label={paymentMethod ? t("subs.card.change") : t("subs.card.add")}
      className={embedded ? "text-sm font-semibold text-[#8E4636]" : `${accountPrimaryCta} w-fit max-[599px]:w-full`}
      onClick={() => setOpen(true)}
    >
      {/* D49: no card yet: add one (not "change"). */}
      {paymentMethod ? (embedded ? t("subs.card.changeShort") : t("subs.card.change")) : t("subs.card.add")}
    </button>
  ) : null;

  const setup = (
    <>
      {open && !session ? (
        <div className="flex flex-col gap-3">
          {/* 2026-11-30: one line; the customer's own agreement (with its card authorisation) is its link. */}
          {agreement ? (
            <ConsentItem
              title={t("subs.checkout.agreementTitle")}
              agreeText={t("subs.card.acceptAgreement", linkSlots(["doc"]))}
              docLabel={t("subs.card.agreementDoc")}
              text={agreement.text}
              textLanguage={agreement.textLanguage}
              checked={accepted}
              onChange={setAccepted}
            />
          ) : (
            <p className="m-0 text-body-sm" role="status">
              {t("subs.card.agreementMissing")}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={`${accountPrimaryCta} max-[599px]:w-full disabled:opacity-60`}
              disabled={!accepted || !agreement || busy}
              onClick={() => void start()}
            >
              {busy ? t("subs.cardSetup.starting") : t("subs.cardSetup.continue")}
            </button>
            <button type="button" className="h-11 underline" disabled={busy} onClick={() => setOpen(false)}>
              {paymentMethod ? t("subs.card.keep") : t("subs.card.notNow")}
            </button>
          </div>
        </div>
      ) : null}
      {session && stripePromise ? (
        <Elements stripe={stripePromise} options={{ clientSecret: session.clientSecret }}>
          <ReplacementCardForm
            returnPath={returnPath}
            busy={busy}
            firstCard={!paymentMethod}
            onMessage={setMessage}
            onConfirm={confirmReplacement}
          />
        </Elements>
      ) : null}
      {message ? (
        <p className="m-0 text-body-sm" role="alert">
          {message}
        </p>
      ) : null}
    </>
  );

  if (embedded) {
    return (
      <div id="payment-method" ref={anchorRef} className="flex scroll-mt-28 flex-col gap-3">
        <div className="flex items-center gap-3 rounded-xl bg-[#F8F4EC] px-3.5 py-3">
          {/* U104: a drawn card, not a "▭" character. */}
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#8E4636]" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <rect x="3" y="6" width="18" height="12" rx="2" />
              <path d="M3 10h18M7 14.5h3" />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold"><bdi>{cardName}</bdi></div>
            {paymentMethod ? <div className="text-xs text-[#6E5A50]">{nextChargeLabel ?? cardDetail}</div> : cardSummary}
          </div>
          {changeButton}
        </div>
        {setup}
      </div>
    );
  }

  return (
    <section className={accountPanel} aria-labelledby="subscription-payment-method">
      <div id="payment-method" ref={anchorRef} className={`${accountPanelBody} flex scroll-mt-28 flex-col gap-3`}>
        <h2 id="subscription-payment-method" className="m-0 text-body-lg font-semibold">
          {t("subs.card.title")}
        </h2>
        {cardSummary}
        {changeButton}
        {setup}
      </div>
    </section>
  );
}

/**
 * D170: the card being saved on a gateway's own page, kept for the return (the gateway's return
 * page is set before the card exists). Session storage of this tab only; the server checks the card
 * is this customer's and reads it from the gateway before using it.
 */
const GATEWAY_CARD_KEY = (subscriptionId: string) => `sa-sub-gateway-card:${subscriptionId}`;

function rememberGatewayCard(subscriptionId: string, instrumentId: string) {
  window.sessionStorage.setItem(GATEWAY_CARD_KEY(subscriptionId), instrumentId);
}

function forgetGatewayCard(subscriptionId: string) {
  window.sessionStorage.removeItem(GATEWAY_CARD_KEY(subscriptionId));
}

function takeGatewayCard(subscriptionId: string): string | null {
  const instrumentId = window.sessionStorage.getItem(GATEWAY_CARD_KEY(subscriptionId));
  forgetGatewayCard(subscriptionId);
  return instrumentId?.trim() || null;
}

/** The card to confirm when the gateway's page sent the shopper back here (step `card`), else null. */
function gatewayReturnCard(subscriptionId: string): string | null {
  if (typeof window === "undefined") return null;
  const returned = readGatewayReturn(window.location.search);
  if (returned?.kind !== "card") return null;
  return returned.cardId ?? takeGatewayCard(subscriptionId);
}
