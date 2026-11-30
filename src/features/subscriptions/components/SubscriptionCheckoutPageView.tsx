"use client";

import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { getStripe } from "@/lib/stripe/getStripe";

import { listCustomerAddresses, createCustomerAddress } from "@/features/account/api/customerAccount.service";
import type { StorefrontCustomerAddressView } from "@/features/account/types/customerAccount";
import { matchCountryRegion, regionsForCountry } from "@/features/account/data/regionsByCountry";
import { CheckoutDelivery } from "@/features/checkout/components/checkout/CheckoutDelivery";
import { CheckoutShippingMethod } from "@/features/checkout/components/checkout/CheckoutShippingMethod";
import type { AddressFields } from "@/features/checkout/utils/addressSnapshot";
import { formatMoney } from "@/lib/format/money";
import { ApiClientError } from "@/lib/api/apiError";
import { useApiQuery } from "@/lib/api/queryHooks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { SideSheet } from "@/components/ui/SideSheet";
import { getBrand } from "@/lib/brand";
import { localizeHref } from "@/lib/i18n/localePath";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { GooglePlacesProvider } from "@/lib/google/GooglePlacesProvider";
import type { ParsedStreetAddress } from "@/lib/google/parseGooglePlace";
import { useAuthStore } from "@/stores/useAuthStore";
import {
  cbox,
  cboxHead,
  checkoutBadges,
  checkoutCta,
  checkoutError,
  checkoutForm,
  checkoutHead,
  checkoutLayout,
  checkoutLegal,
  checkoutLines,
  checkoutStepCurrent,
  checkoutSteps,
  checkoutSummary,
  checkoutSummaryChevron,
  checkoutSummaryOpen,
  checkoutSummaryToggle,
  checkoutSummaryToggleTotal,
  checkoutTotals,
  checkoutTotalsLine,
  coline,
  colineBody,
  colineMedia,
  colineMeta,
  colineName,
  colinePrice,
  colineTop,
  fldFull,
  fldSelect,
  payOpt,
  payOptActive,
  payOptNote,
  payOptTitle,
  payOptions,
  stripePayCta,
  stripePayForm,
} from "@/styles/checkoutChrome";
import { checkoutCrumbsList, collectionHeadFlush, crumbs, pageTitle } from "@/styles/shopChrome";
import { pageContainer } from "@/styles/siteChrome";

import {
  beginSubscriptionCheckout,
  getSubscriptionConsent,
  getMySubscription,
  listSubscriptionDeliveryMethods,
  listSubscriptionPlans,
  readSubscriptionCheckout,
  registerSubscription,
  type SubscriptionCheckoutView,
} from "../api/subscription.api";
import { subscriptionKeys } from "../api/subscription.keys";
import { publishableKeyOf, websiteSupportsProvider } from "../utils/cardSetup";
import { disclosureOutdated, isSubscriptionFeatureDisabled, pendingSignup } from "../utils/subscriptionErrors";
import {
  activeRegistrationConsent,
  buildRegisterBody,
  registrationFingerprint,
  registrationIdempotencyKey,
} from "../utils/subscriptionRules";
import { SubscriptionCheckoutSuccess } from "./SubscriptionCheckoutSuccess";
import { SubscriptionMonthlyTracker } from "./SubscriptionMonthlyTracker";
import {
  beginCheckoutBody,
  lockedCheckoutAddress,
  shouldBeginSubscriptionCheckout,
  subscriptionCheckoutPath,
  subscriptionCheckoutResultCopy,
  subscriptionCheckoutSucceeded,
  subscriptionDeliveryChoices,
  subscriptionPayToday,
} from "../utils/subscriptionCheckout";
import {
  SubscriptionErrorNotice,
  SubscriptionSignupGate,
  SubscriptionsNotOffered,
  type SubscriptionSignupContext,
} from "./SubscriptionStates";

const EMPTY_ADDRESS: AddressFields = {
  fullName: "",
  phone: "",
  address1: "",
  address2: "",
  city: "",
  emirate: "",
  postalCode: "",
};

function readDraft(raw: string): { mode: "SURPRISE" | "QUEUE"; selected: string[]; audience: "MEN" | "WOMEN" } {
  if (!raw) return { mode: "QUEUE", selected: [], audience: "MEN" };
  try {
    const parsed = JSON.parse(raw) as { mode?: string; selected?: unknown; audience?: string };
    const selected = Array.isArray(parsed.selected)
      ? parsed.selected.filter((id): id is string => typeof id === "string")
      : [];
    return {
      mode: parsed.mode === "SURPRISE" ? "SURPRISE" : "QUEUE",
      selected,
      audience: parsed.audience === "WOMEN" ? "WOMEN" : "MEN",
    };
  } catch {
    return { mode: "QUEUE", selected: [], audience: "MEN" };
  }
}

function draftFor(planCode: string): { mode: "SURPRISE" | "QUEUE"; selected: string[]; audience: "MEN" | "WOMEN" } {
  return readDraft(sessionStorage.getItem(`sa-sub-draft:${planCode}`) ?? "");
}

/** URLs in legal text become links; everything else stays plain text. */
function LinkedText({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s<>"')]+[^\s<>"').,;:])/g);
  return (
    <>
      {parts.map((part, index) =>
        /^https?:\/\//.test(part) ? (
          <a key={index} href={part} target="_blank" rel="noreferrer" className="break-all underline">
            {part}
          </a>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

/**
 * U6/U74: one legal document as one agree line. The document's name inside the sentence is the
 * link that opens its full wording in a sheet (as Terms and Privacy links do), so the checkbox
 * reads as one plain sentence and the long text is one tap away. The sentence is one message
 * with a {doc} placeholder (TextWithLinks), so each language keeps its own word order.
 */
function ConsentItem({
  title,
  agreeText,
  docLabel,
  text,
  textLanguage,
  checked,
  onChange,
}: {
  /** The document's title, the sheet's heading. */
  title: string;
  /** The agree sentence made with linkSlots(["doc"]). */
  agreeText: string;
  docLabel: string;
  text: string;
  textLanguage?: string | null;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  const t = useShopCopy();
  const [open, setOpen] = useState(false);
  const headingId = useId();
  const sentenceId = useId();
  return (
    <>
      <label className="flex items-start gap-3 text-[14px] leading-[1.5] text-[#2B1D17]">
        <input
          type="checkbox"
          className="mt-[3px] size-4 shrink-0 accent-[#8E4636]"
          // U54: named by its sentence (a label holding a button is not named reliably).
          aria-labelledby={sentenceId}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span id={sentenceId} className="min-w-0">
          <TextWithLinks
            text={agreeText}
            links={{
              doc: (
                <button
                  type="button"
                  className="cursor-pointer border-0 bg-transparent p-0 font-medium text-[#8E4636] underline underline-offset-2"
                  title={t("subs.checkout.readFullText")}
                  onClick={(event) => {
                    // The link opens the document; it does not tick the box.
                    event.preventDefault();
                    setOpen(true);
                  }}
                >
                  {docLabel}
                </button>
              ),
            }}
          />
        </span>
      </label>
      <SideSheet open={open} onClose={() => setOpen(false)} labelledBy={headingId}>
        <div className="flex h-full w-[min(100vw,480px)] flex-col bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-[#E6DCCB] px-5 py-4">
            <h2 id={headingId} className="m-0 text-[16px] font-semibold text-[#2B1D17]">
              {title}
            </h2>
            <button
              type="button"
              className="cursor-pointer rounded-full border border-[#E6DCCB] bg-white px-3 py-1 text-[13px] text-[#2B1D17]"
              onClick={() => setOpen(false)}
            >
              {t("subs.checkout.closeDocument")}
            </button>
          </div>
          <div
            className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-[14px] leading-[1.6] text-[#5A463C]"
            lang={textLanguage ?? undefined}
            dir="auto"
          >
            <p className="m-0 whitespace-pre-line break-words">
              <LinkedText text={text} />
            </p>
          </div>
        </div>
      </SideSheet>
    </>
  );
}

function PayForm({
  onConfirmed,
  countryCode,
}: {
  onConfirmed: () => Promise<void>;
  /** F18: the market's country as the card's default billing country (not the browser's). */
  countryCode?: string | null;
}) {
  const t = useShopCopy();
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // U90: Stripe's form takes a few seconds to appear; say so instead of an empty space.
  const [formReady, setFormReady] = useState(false);

  async function confirm() {
    if (!stripe || !elements || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await stripe.confirmPayment({ elements, redirect: "if_required" });
      if (result.error) {
        // Stripe words its own errors in the page language (Elements locale).
        setError(result.error.message ?? t("subs.checkout.paymentNotConfirmed"));
        return;
      }
      await onConfirmed();
    } catch (err) {
      setError(getUserFacingErrorMessage(err, t("subs.checkout.paymentNotConfirmed"), t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${stripePayForm} mt-4 flex flex-col`}>
      {formReady ? null : <p className="m-0 text-[0.9rem] text-[#6E5A50]" role="status">{t("subs.card.formLoading")}</p>}
      <PaymentElement
        options={countryCode ? { defaultValues: { billingDetails: { address: { country: countryCode } } } } : undefined}
        onReady={() => setFormReady(true)}
      />
      {error ? <p className={checkoutError} role="alert">{error}</p> : null}
      <button type="button" className={`${checkoutCta} ${stripePayCta}`} disabled={!stripe || !elements || busy} onClick={() => void confirm()}>
        <span>{busy ? t("subs.checkout.processing") : t("subs.checkout.payToday")}</span>
        <b aria-hidden="true">↗</b>
      </button>
    </div>
  );
}

/**
 * Subscription checkout: register (or continue an unpaid sign-up, `?agreement=`),
 * then pay the first month with the market's payment provider. Rendered only
 * while the address's market sells subscriptions; the market (zone, country,
 * currency) is the confirmed market of this address, never a default.
 */
export function SubscriptionCheckoutPageView({ planCode }: { planCode: string }) {
  return (
    <SubscriptionSignupGate
      wrap={(node) => (
        <section className={collectionHeadFlush}>
          <div className={pageContainer}>{node}</div>
        </section>
      )}
    >
      {(context) => <SubscriptionCheckout planCode={planCode} context={context} />}
    </SubscriptionSignupGate>
  );
}

type Failure = { error: unknown; fallback: string };

function SubscriptionCheckout({ planCode, context }: { planCode: string; context: SubscriptionSignupContext }) {
  const t = useShopCopy();
  // The brand's own Terms and Privacy pages (Sapil's differ from Swiss Arabian's).
  const brandLegal = getBrand().legal;
  // Keeps the page language on every navigation (/ar/subscriptions → /ar/subscriptions/CODE).
  const router = useLocaleRouter();
  const pathname = usePathname();
  const authed = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const { market, settings, programName } = context;
  const zoneCode = market.zoneCode;
  const checkoutZoneId = market.zoneId;
  const countryCode = market.countryCode;
  const regionSet = regionsForCountry(countryCode);
  const plans = useApiQuery(subscriptionKeys.plans(zoneCode), () => listSubscriptionPlans(zoneCode));
  // Legal texts are filled by the server for this market and plan (their keys name the plan's name
  // and price); the hash of each text as shown goes back with the acceptance.
  const consent = useApiQuery(subscriptionKeys.consent(zoneCode, "", "REGISTRATION", planCode), () =>
    getSubscriptionConsent(zoneCode, "REGISTRATION", planCode),
  );
  const mandate = useApiQuery(subscriptionKeys.consent(zoneCode, "", "CARD_MANDATE", planCode), () =>
    getSubscriptionConsent(zoneCode, "CARD_MANDATE", planCode),
  );
  // Key terms shown before sign-up (decision 7): the market's published DISCLOSURE notice, if any.
  const disclosure = useApiQuery(subscriptionKeys.consent(zoneCode, "", "DISCLOSURE", planCode), () =>
    getSubscriptionConsent(zoneCode, "DISCLOSURE", planCode),
  );
  const addresses = useApiQuery(["subscription-checkout", "addresses"], listCustomerAddresses, { enabled: authed });
  const plan = (plans.data ?? []).find((item) => item.planCode === planCode) ?? null;
  const activeConsent = activeRegistrationConsent(consent.data);
  // The card authorisation is its own published document (decision 7a), accepted with its own tick.
  const activeMandate = activeRegistrationConsent(mandate.data);
  const activeDisclosure = activeRegistrationConsent(disclosure.data);
  // The unpaid sign-up to continue: the address's `?agreement=` (account page,
  // SUB_PENDING_SIGNUP_EXISTS), else the one this tab started.
  const linkedAgreementId = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("agreement")?.trim() ?? "",
    () => "",
  );
  const storedAgreementId = useSyncExternalStore(
    () => () => {},
    () => sessionStorage.getItem(`sa-sub-agreement:${planCode}`) ?? "",
    () => "",
  );
  const [createdAgreementId, setCreatedAgreementId] = useState("");
  const [droppedStoredId, setDroppedStoredId] = useState(false);
  const resumableId = linkedAgreementId || storedAgreementId;
  const agreementId = createdAgreementId || (droppedStoredId ? "" : resumableId);
  // U77: the checkout carries the choices made on the plan's page (Surprise me or the list). Opened
  // directly with none, and no sign-up to continue, it sends the shopper there to choose first,
  // instead of failing later with "Add at least one fragrance".
  const hasDraft = useSyncExternalStore(
    () => () => {},
    () => Boolean(sessionStorage.getItem(`sa-sub-draft:${planCode}`)),
    () => true,
  );
  useEffect(() => {
    if (!hasDraft && !agreementId) router.replace(`/subscriptions/${encodeURIComponent(planCode)}`);
  }, [hasDraft, agreementId, planCode, router]);
  const savedAgreement = useApiQuery(
    subscriptionKeys.detail(agreementId, zoneCode),
    () => getMySubscription(agreementId, zoneCode),
    { enabled: Boolean(agreementId && authed) },
  );
  const deliveryQuery = useApiQuery(
    subscriptionKeys.deliveryMethods(zoneCode, countryCode),
    () => listSubscriptionDeliveryMethods(zoneCode, countryCode),
    { enabled: authed },
  );
  const deliveryMethods = useMemo(() => deliveryQuery.data ?? [], [deliveryQuery.data]);
  const addressLock = lockedCheckoutAddress(savedAgreement.data?.customerAddressId);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [shipping, setShipping] = useState<AddressFields>(EMPTY_ADDRESS);
  // U76: a customer with saved addresses starts on their default one, not on "Add a new address".
  const [preselectedSaved, setPreselectedSaved] = useState(false);
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [mandateAccepted, setMandateAccepted] = useState(false);
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<SubscriptionCheckoutView | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [filledLock, setFilledLock] = useState<string | null>(null);
  const [filledEmail, setFilledEmail] = useState(false);
  const posted = useRef(false);
  const opening = useRef(false);
  const orderImage = plan?.imageUrl?.trim() || savedAgreement.data?.imageUrl?.trim() || null;
  // The shopper's delivery choice, or the first available method by default.
  const activeDeliveryId = selectedDeliveryId ?? deliveryMethods[0]?.zoneDeliveryMethodId ?? null;
  const selectedMethod = deliveryMethods.find((method) => method.zoneDeliveryMethodId === activeDeliveryId) ?? null;

  const amounts = checkout
    ? subscriptionPayToday(checkout, t)
    : plan
      ? subscriptionPayToday({
          currencyCode: plan.currencyCode,
          amount: plan.amount,
          shippingAmount: plan.shippingAmount ?? "0.00",
          monthlyTotal: plan.monthlyTotal ?? plan.amount,
        }, t)
      : null;
  // The market payment account's provider and key, used as the backend gives them.
  const providerSupported = checkout ? websiteSupportsProvider(checkout.providerCode) : true;
  const publishableKey = providerSupported ? publishableKeyOf(checkout?.publishableKey) : null;
  const stripePromise = useMemo(() => (publishableKey ? getStripe(publishableKey) : null), [publishableKey]);

  /**
   * Read the agreement's checkout. Only the shopper's own submit (after ticking
   * the agreement) may open the payment (`allowBegin`): resuming a page never
   * records a consent the shopper did not give.
   */
  async function refreshPayment(id: string, allowBegin: boolean) {
    if (opening.current) return;
    opening.current = true;
    const postKey = `sa-sub-checkout-post:${id}`;
    try {
      let view = await readSubscriptionCheckout(id, zoneCode);
      if (
        allowBegin &&
        shouldBeginSubscriptionCheckout({
          alreadyPosted: posted.current || sessionStorage.getItem(postKey) === "1",
          view,
        })
      ) {
        const body = beginCheckoutBody({
          zoneCode,
          consentTextVersion: activeMandate?.version ?? "",
          consentTextHash: activeMandate?.textHash ?? "",
          recurringUseAccepted: true,
          deliveryMethodCode: selectedMethod?.methodCode ?? "",
        });
        if (!body) return;
        posted.current = true;
        sessionStorage.setItem(postKey, "1");
        try {
          view = await beginSubscriptionCheckout(id, body);
        } catch (err) {
          posted.current = false;
          sessionStorage.removeItem(postKey);
          throw err;
        }
      }
      setCheckout(view);
      if (subscriptionCheckoutSucceeded(view)) await savedAgreement.refetch();
    } finally {
      opening.current = false;
    }
  }

  function missingSubscription(err: unknown): boolean {
    return err instanceof ApiClientError && err.code === "SUBSCRIPTION_NOT_FOUND";
  }

  /** Continue the shopper's existing unpaid sign-up (SUB_PENDING_SIGNUP_EXISTS). */
  function continuePendingSignup(pending: { subscriptionId: string; planCode: string }): boolean {
    if (pending.planCode !== planCode) {
      router.push(subscriptionCheckoutPath(pending.planCode, pending.subscriptionId));
      return false;
    }
    sessionStorage.setItem(`sa-sub-agreement:${planCode}`, pending.subscriptionId);
    setDroppedStoredId(false);
    setCreatedAgreementId(pending.subscriptionId);
    router.replace(subscriptionCheckoutPath(planCode, pending.subscriptionId));
    return true;
  }

  async function registerAndPay() {
    if (!plan || !activeConsent || !activeMandate || !disclosure.isSuccess || busy || !accepted || !mandateAccepted) return;
    if (!authed) {
      router.push(`/login?returnTo=${encodeURIComponent(localizeHref(subscriptionCheckoutPath(planCode, agreementId || null), pathname))}`);
      return;
    }
    setBusy(true);
    setFailure(null);
    try {
      let id = savedAgreement.isError ? "" : agreementId;
      if (id) {
        try {
          await refreshPayment(id, true);
          return;
        } catch (err) {
          if (!missingSubscription(err)) throw err;
          sessionStorage.removeItem(`sa-sub-agreement:${planCode}`);
          setDroppedStoredId(true);
          setCreatedAgreementId("");
          id = "";
        }
      }
      if (!id) {
        let addressId = selectedAddressId;
        if (!addressId) {
          if (!shipping.address1 || !shipping.fullName) {
            setFailure({ error: null, fallback: t("subs.checkout.chooseAddress") });
            return;
          }
          const [firstName, ...rest] = shipping.fullName.trim().split(/\s+/);
          const createdAddress = await createCustomerAddress({
            type: "SHIPPING",
            firstName,
            lastName: rest.join(" ") || firstName,
            address1: shipping.address1,
            address2: shipping.address2 || null,
            city: shipping.city,
            province: shipping.emirate,
            postalCode: shipping.postalCode,
            countryCode,
            phone: shipping.phone,
            ...(checkoutZoneId ? { zoneId: checkoutZoneId } : {}),
          });
          addressId = createdAddress.id;
        }
        const draft = draftFor(planCode);
        const variantIds = draft.mode === "SURPRISE" ? [] : draft.selected;
        const body = buildRegisterBody({
          zoneCode,
          planCode,
          mode: draft.mode,
          audience: draft.audience,
          variantIds,
          customerAddressId: addressId,
          consentTextVersion: activeConsent.version,
          consentTextHash: activeConsent.textHash,
          disclosureVersion: activeDisclosure?.version ?? null,
          disclosureTextHash: activeDisclosure?.textHash ?? null,
          allowedVariantIds: variantIds,
          queueLimit: settings.queueLimit,
        });
        try {
          const created = await registerSubscription(body, registrationIdempotencyKey(registrationFingerprint(body), sessionStorage));
          id = created.id;
          sessionStorage.setItem(`sa-sub-agreement:${planCode}`, id);
          setCreatedAgreementId(id);
        } catch (err) {
          // An unpaid sign-up for this plan already exists: continue that one.
          const pending = pendingSignup(err);
          if (!pending || !continuePendingSignup(pending)) throw err;
          id = pending.subscriptionId;
        }
      }
      await refreshPayment(id, true);
    } catch (err) {
      if (disclosureOutdated(err)) void disclosure.refetch();
      setFailure({ error: err, fallback: t("subs.checkout.startFailed") });
    } finally {
      setBusy(false);
    }
  }

  // A stored agreement the server no longer has pending is dropped once
  // (decided during render; the flag keeps the decision stable afterwards).
  const storedAgreementGone =
    Boolean(resumableId) &&
    !createdAgreementId &&
    (savedAgreement.isFetched || savedAgreement.isError) &&
    (savedAgreement.isError ||
      savedAgreement.data?.status !== "PENDING_ACTIVATION" ||
      savedAgreement.data?.planCode !== planCode);
  if (storedAgreementGone && !droppedStoredId) {
    setDroppedStoredId(true);
    setFailure(null);
  }
  useEffect(() => {
    if (droppedStoredId) sessionStorage.removeItem(`sa-sub-agreement:${planCode}`);
  }, [droppedStoredId, planCode]);

  useEffect(() => {
    if (!agreementId || !authed || savedAgreement.isError) return;
    if (!createdAgreementId && (!savedAgreement.isFetched || savedAgreement.data?.status !== "PENDING_ACTIVATION")) return;
    // Resume: read only. Opening a payment waits for the shopper's submit.
    void refreshPayment(agreementId, false).catch((err: unknown) => {
      if (missingSubscription(err)) {
        sessionStorage.removeItem(`sa-sub-agreement:${planCode}`);
        setDroppedStoredId(true);
        setCreatedAgreementId("");
        setFailure(null);
        return;
      }
      setFailure({ error: err, fallback: t("subs.checkout.loadFailed") });
    });
    // Resume an existing agreement once. Polling and Stripe confirmation read again themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agreementId, zoneCode, authed, createdAgreementId, savedAgreement.isFetched, savedAgreement.data?.status]);

  function addressFields(address: StorefrontCustomerAddressView): AddressFields {
    return {
      fullName: address.fullName || [address.firstName, address.lastName].filter(Boolean).join(" "),
      phone: address.phoneE164 || "",
      address1: address.address1,
      address2: address.address2 || "",
      city: address.city || "",
      emirate: matchCountryRegion(countryCode, address.province, address.city) || address.province || "",
      postalCode: address.postalCode || "",
    };
  }

  function applyPlace(parsed: ParsedStreetAddress) {
    const country = parsed.countryCode || countryCode;
    setShipping((prev) => ({
      ...prev,
      address1: parsed.address1 || prev.address1,
      address2: parsed.address2 || prev.address2,
      city: parsed.city || prev.city,
      emirate: matchCountryRegion(country, parsed.province, parsed.city) || parsed.province || prev.emirate,
      postalCode: parsed.postalCode || prev.postalCode,
    }));
  }

  const savedRows = addresses.data ?? [];
  const lockedAddress = savedRows.find((address) => address.id === addressLock.addressId);
  const profileEmail = user?.email.includes("@") ? user.email : "";
  if (lockedAddress && filledLock !== lockedAddress.id) {
    setFilledLock(lockedAddress.id);
    setShipping(addressFields(lockedAddress));
  }
  if (
    !preselectedSaved &&
    !addressLock.locked &&
    savedRows.length > 0 &&
    selectedAddressId === "" &&
    !shipping.address1.trim()
  ) {
    const pick = savedRows.find((address) => address.isDefaultShipping) ?? savedRows[0];
    setPreselectedSaved(true);
    setSelectedAddressId(pick.id);
    setShipping(addressFields(pick));
  }
  if (profileEmail && !filledEmail) {
    setFilledEmail(true);
    setEmail((prev) => prev || profileEmail);
    // F17: the profile's name and mobile, unless a saved address already filled them.
    const profileName = user?.fullName?.trim() || [user?.firstName, user?.lastName].filter(Boolean).join(" ");
    setShipping((prev) => ({
      ...prev,
      fullName: prev.fullName || profileName || "",
      phone: prev.phone || user?.phoneE164 || "",
    }));
  }

  async function afterStripe() {
    if (!agreementId) return;
    let view = await readSubscriptionCheckout(agreementId, zoneCode);
    for (let attempt = 0; attempt < 3 && (view.paymentState === "PROCESSING" || view.paymentState === "REQUIRES_CUSTOMER_ACTION"); attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      view = await readSubscriptionCheckout(agreementId, zoneCode);
    }
    setCheckout(view);
    if (subscriptionCheckoutSucceeded(view)) await savedAgreement.refetch();
  }

  // The plan's and checkout's own currency; the market's currency only before either loads.
  const currencyCode = checkout?.currencyCode || plan?.currencyCode || market.currencyCode;
  const payTodayRaw = checkout?.monthlyTotal ?? plan?.monthlyTotal ?? plan?.amount ?? "";
  const payTodayNumber = Number(payTodayRaw);
  const summaryTotal = payTodayRaw !== "" && Number.isFinite(payTodayNumber) ? formatMoney(payTodayNumber, currencyCode) : "";
  // U7: what still stops "Continue to payment", said next to the button instead of a silent grey button.
  const continueBlockers = [
    deliveryQuery.isSuccess && !selectedMethod ? t("subs.checkout.needShipping") : null,
    activeConsent && !accepted ? t("subs.checkout.needAgreement") : null,
    activeMandate && !mandateAccepted ? t("subs.checkout.needMandate") : null,
  ].filter((line): line is string => Boolean(line));
  const signupsClosed = [plans.error, consent.error, deliveryQuery.error, failure?.error].some(isSubscriptionFeatureDisabled);

  if (signupsClosed) {
    // The market's setting was switched off after the page loaded.
    return (
      <section className={collectionHeadFlush}>
        <div className={pageContainer}>
          <SubscriptionsNotOffered programName={programName} />
        </div>
      </section>
    );
  }

  return (
    <div>
      <section className={collectionHeadFlush} aria-labelledby="checkout-heading">
        <div className={pageContainer}>
          <nav className={crumbs} aria-label={t("subs.checkout.breadcrumb")}>
            <ol className={checkoutCrumbsList} role="list">
              <li><LocaleLink href="/">{t("home")}</LocaleLink></li>
              <li><LocaleLink href={`/subscriptions/${encodeURIComponent(planCode)}`}><bdi>{programName}</bdi></LocaleLink></li>
              <li aria-current="page">{t("pages.title.checkout")}</li>
            </ol>
          </nav>
          <header className={checkoutHead}>
            <h1 className={pageTitle} id="checkout-heading">{t("pages.title.checkout")}</h1>
            <ol className={checkoutSteps}>
              <li><LocaleLink href={`/subscriptions/${encodeURIComponent(planCode)}`}><bdi>{programName}</bdi></LocaleLink></li>
              <li aria-hidden="true">·</li>
              <li className={checkoutStepCurrent}>{t("subs.checkout.detailsStep")}</li>
            </ol>
          </header>
          {checkout && subscriptionCheckoutSucceeded(checkout) ? (
            <div className="flex flex-col gap-6">
              <SubscriptionCheckoutSuccess
                planName={plan?.name ?? planCode}
                currencyCode={checkout.currencyCode}
                monthlyTotal={checkout.monthlyTotal}
                nextBillingAt={savedAgreement.data?.status === "ACTIVE" ? savedAgreement.data.nextBillingAt : null}
                subscriptionId={checkout.subscriptionId}
                orderState={checkout.orderState}
                orderNumber={checkout.orderNumber}
                orderId={checkout.orderId}
                orderStatus={checkout.orderStatus}
                fulfillmentStatus={checkout.fulfillmentStatus}
              />
              {savedAgreement.data ? <SubscriptionMonthlyTracker detail={savedAgreement.data} /> : null}
            </div>
          ) : (
          <div className={checkoutLayout}>
            <button
              type="button"
              className={checkoutSummaryToggle}
              aria-expanded={summaryOpen}
              aria-controls="checkout-summary"
              onClick={() => setSummaryOpen((open) => !open)}
            >
              <span>{t("orders.summary")}</span>
              <span className={checkoutSummaryToggleTotal} dir="ltr">
                {summaryTotal}
                <i className={checkoutSummaryChevron} aria-hidden="true" />
              </span>
            </button>
            <GooglePlacesProvider>
              <form
                className={checkoutForm}
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!event.currentTarget.reportValidity()) return;
                  void registerAndPay();
                }}
              >
                <CheckoutDelivery
                  email={email}
                  onEmail={setEmail}
                  shipping={shipping}
                  bind={(field) => ({
                    value: shipping[field] ?? "",
                    onChange: (event) => {
                      setSelectedAddressId("");
                      setShipping((prev) => ({ ...prev, [field]: event.target.value }));
                    },
                  })}
                  onPhone={(phone) => { setSelectedAddressId(""); setShipping((prev) => ({ ...prev, phone })); }}
                  onAddress1={(address1) => { setSelectedAddressId(""); setShipping((prev) => ({ ...prev, address1 })); }}
                  onPlace={applyPlace}
                  countryCode={countryCode}
                  regionSet={regionSet}
                  beforeFields={savedRows.length > 0 && !addressLock.locked ? (
                    <label className={fldFull}>
                      <span>{t("subs.checkout.savedAddress")}</span>
                      <div className={fldSelect}>
                        <select
                          aria-label={t("account.deliveryAddress")}
                          value={selectedAddressId}
                          onChange={(event) => {
                            const id = event.target.value;
                            setSelectedAddressId(id);
                            const address = savedRows.find((item) => item.id === id);
                            setShipping(address ? addressFields(address) : EMPTY_ADDRESS);
                          }}
                        >
                          <option value="">{t("subs.checkout.newAddress")}</option>
                          {savedRows.map((address) => (
                            <option key={address.id} value={address.id}>
                              {[address.address1, address.city].filter(Boolean).join(", ")}
                            </option>
                          ))}
                        </select>
                        <b aria-hidden="true">▾</b>
                      </div>
                    </label>
                  ) : null}
                />
                {deliveryQuery.isError ? (
                  <SubscriptionErrorNotice
                    error={deliveryQuery.error}
                    fallback={t("subs.checkout.deliveryFailed")}
                    onRetry={() => void deliveryQuery.refetch()}
                  />
                ) : (
                  <CheckoutShippingMethod
                    methods={subscriptionDeliveryChoices(deliveryMethods, plan?.shippingAmount ?? checkout?.shippingAmount)}
                    selectedId={activeDeliveryId}
                    status={deliveryQuery.isSuccess ? "ready" : "loading"}
                    submitting={busy}
                    currency={currencyCode}
                    onSelect={setSelectedDeliveryId}
                  />
                )}
                <section className={cbox}>
                  <header className={cboxHead}><h2>{t("subs.checkout.paymentMethod")}</h2></header>
                  <div className={payOptions} role="radiogroup" aria-label={t("subs.checkout.paymentMethod")}>
                    <label className={`${payOpt} ${payOptActive}`}>
                      <input type="radio" name="subscriptionPay" checked onChange={() => undefined} />
                      <span>
                        <span className={payOptTitle}>{t("subs.card.card")}</span>
                        <span className={payOptNote}>{t("subs.checkout.cardBrands")}</span>
                      </span>
                    </label>
                  </div>
                  {checkout && !providerSupported ? (
                    <p className={checkoutError} role="alert">{t("subs.payment.providerUnavailable")}</p>
                  ) : null}
                  {checkout?.testMode ? <p role="note">{t("subs.checkout.testMode")}</p> : null}
                  {activeDisclosure ? (
                    <section aria-labelledby="subscription-key-terms" lang={activeDisclosure.textLanguage ?? undefined}>
                      <h3 id="subscription-key-terms">{t("subs.checkout.keyTerms")}</h3>
                      <p className="whitespace-pre-line">{activeDisclosure.text}</p>
                    </section>
                  ) : null}
                  {/* U74: the agreements before the card form, each one sentence with its document as the link. */}
                  <div className="flex flex-col gap-3 rounded-[14px] border border-[#E6DCCB] bg-white p-4">
                    {activeConsent ? (
                      <ConsentItem
                        title={t("subs.checkout.agreementTitle")}
                        agreeText={t("subs.checkout.agreementAgree", linkSlots(["doc"]))}
                        docLabel={t("subs.checkout.agreementDoc")}
                        text={activeConsent.text}
                        textLanguage={activeConsent.textLanguage}
                        checked={accepted}
                        onChange={setAccepted}
                      />
                    ) : null}
                    {activeMandate ? (
                      <ConsentItem
                        title={t("subs.checkout.mandateTitle")}
                        agreeText={t("subs.checkout.mandateAgree", { amount: summaryTotal, ...linkSlots(["doc"]) })}
                        docLabel={t("subs.checkout.mandateDoc")}
                        text={activeMandate.text}
                        textLanguage={activeMandate.textLanguage}
                        checked={mandateAccepted}
                        onChange={setMandateAccepted}
                      />
                    ) : mandate.isSuccess ? (
                      <p className={checkoutError} role="alert">{t("subs.checkout.mandateUnavailable")}</p>
                    ) : null}
                    <p className="m-0 text-[12.5px] leading-[1.5] text-[#5A463C]">
                      <TextWithLinks
                        text={t("subs.checkout.termsAgree", linkSlots(["terms", "privacy"]))}
                        links={{
                          terms: (
                            <LocaleLink href={brandLegal.terms} target="_blank" className="font-medium text-[#8E4636] underline underline-offset-2">
                              {t("checkout.legalTerms")}
                            </LocaleLink>
                          ),
                          privacy: (
                            <LocaleLink href={brandLegal.privacy} target="_blank" className="font-medium text-[#8E4636] underline underline-offset-2">
                              {t("checkout.legalPrivacy")}
                            </LocaleLink>
                          ),
                        }}
                      />
                    </p>
                  </div>
                  {checkout?.clientSecret && stripePromise ? (
                    <Elements stripe={stripePromise} options={{ clientSecret: checkout.clientSecret }}>
                      <PayForm onConfirmed={afterStripe} countryCode={countryCode} />
                    </Elements>
                  ) : null}
                </section>
                {plans.isError ? (
                  <SubscriptionErrorNotice error={plans.error} fallback={t("subs.club.plansFailed")} onRetry={() => void plans.refetch()} />
                ) : null}
                {consent.isError ? (
                  <SubscriptionErrorNotice error={consent.error} fallback={t("subs.checkout.consentFailed")} onRetry={() => void consent.refetch()} />
                ) : null}
                {disclosure.isError ? (
                  <SubscriptionErrorNotice error={disclosure.error} fallback={t("subs.checkout.consentFailed")} onRetry={() => void disclosure.refetch()} />
                ) : null}
                {mandate.isError ? (
                  <SubscriptionErrorNotice error={mandate.error} fallback={t("subs.checkout.consentFailed")} onRetry={() => void mandate.refetch()} />
                ) : null}
                {failure ? <SubscriptionErrorNotice error={failure.error} fallback={failure.fallback} /> : null}
                {checkout ? <p role="status">{subscriptionCheckoutResultCopy(checkout, t)}</p> : null}
                {!checkout?.clientSecret ? (
                  <button type="submit" className={checkoutCta} disabled={busy || !selectedMethod || !accepted || !mandateAccepted || !activeMandate || !disclosure.isSuccess || !providerSupported}>
                    <span>{busy ? t("subs.checkout.starting") : t("subs.checkout.continue")}</span>
                    <b aria-hidden="true">↗</b>
                  </button>
                ) : null}
                {!checkout?.clientSecret && !busy && continueBlockers.length > 0 ? (
                  <ul className="m-0 flex list-disc flex-col gap-1 ps-5 text-[13px] text-[#8E4636]" role="status" aria-label={t("subs.checkout.stillNeeded")}>
                    {continueBlockers.map((line) => <li key={line}>{line}</li>)}
                  </ul>
                ) : null}
                <p className={checkoutLegal}>{t("subs.checkout.legal")}</p>
              </form>
            </GooglePlacesProvider>
            <aside className={`${checkoutSummary} ${summaryOpen ? checkoutSummaryOpen : ""}`} id="checkout-summary" aria-label={t("orders.summary")}>
              <h2>{t("subs.checkout.yourOrder")}</h2>
              <div className={checkoutLines}>
                <article className={coline} style={{ gridTemplateColumns: "112px minmax(0, 1fr)", alignItems: "center" }}>
                  <div className={colineMedia} style={{ width: 112, height: 112 }}>
                    {orderImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={orderImage}
                        alt=""
                        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" }}
                      />
                    ) : null}
                    <b>1</b>
                  </div>
                  <div className={colineBody}>
                    <div className={colineTop}>
                      <h3 className={colineName}>{plan?.name ?? programName}</h3>
                      <p className={colinePrice} dir="ltr">{amounts?.subscription ?? ""}</p>
                    </div>
                    <p className={colineMeta}>{t("subs.checkout.monthly")}</p>
                  </div>
                </article>
              </div>
              <dl className={checkoutTotals}>
                <div><dt>{t("subs.checkout.subscription")}</dt><dd>{amounts?.subscription ?? ""}</dd></div>
                <div><dt>{t("orders.shipping")}</dt><dd>{amounts?.shipping ?? ""}</dd></div>
                <div className={checkoutTotalsLine}><dt>{t("subs.checkout.payToday")}</dt><dd>{amounts?.payToday ?? ""}</dd></div>
              </dl>
              <p className={checkoutBadges}>{t("subs.checkout.badges")}</p>
            </aside>
          </div>
          )}
        </div>
      </section>
    </div>
  );
}
