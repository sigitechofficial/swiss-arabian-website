"use client";

import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { deliverableAddresses } from "@/features/checkout/utils/deliverableAddresses";
import { SavedAddressPicker } from "@/features/checkout/components/SavedAddressPicker";
import { SavedAddressSummary } from "@/features/checkout/components/SavedAddressSummary";
import { FieldErrorsProvider } from "@/features/checkout/components/checkout/FieldErrors";
import { deliveryFieldMessages, fieldControl } from "@/features/checkout/utils/fieldErrors";
import { savedAddressIncomplete } from "@/features/checkout/utils/savedAddressComplete";
import { NEW_ADDRESS_CHOICE, savedAccountAddressFields, touchedFieldFor, townFields } from "@/features/checkout/utils/checkoutPrefill";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { getStripe } from "@/lib/stripe/getStripe";
import { intlLocale } from "@/lib/i18n/locales";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { useShopHasOwnText, useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { toastFailure } from "@/components/ui/Toaster";

import { listCustomerAddresses, createCustomerAddress, updateCustomerAddress } from "@/features/account/api/customerAccount.service";
import type { StorefrontCustomerAddressView } from "@/features/account/types/customerAccount";
import { matchCountryRegion, regionSetFor } from "@/features/account/utils/addressRegions";
import { useRegionSet } from "@/features/account/hooks/useRegionSet";
import { CheckoutDelivery } from "@/features/checkout/components/checkout/CheckoutDelivery";
import { CheckoutContact } from "@/features/checkout/components/checkout/CheckoutContact";
import { CheckoutShippingMethod } from "@/features/checkout/components/checkout/CheckoutShippingMethod";
import { addressLines, type AddressFields } from "@/features/checkout/utils/addressSnapshot";
import { useAddressParts } from "@/features/checkout/hooks/useAddressParts";
import { checkoutFieldRules } from "@/features/checkout/utils/checkoutFields";
import { latinDigits } from "@/features/account/utils/addressFormats";
import { formatMoney } from "@/lib/format/money";
import { ApiClientError } from "@/lib/api/apiError";
import { useApiQuery } from "@/lib/api/queryHooks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { ConsentItem } from "./SubscriptionConsentItem";
import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { localizeHref } from "@/lib/i18n/localePath";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { GooglePlacesProvider } from "@/lib/google/GooglePlacesProvider";
import type { ParsedStreetAddress } from "@/lib/google/parseGooglePlace";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCartStore } from "@/stores/useCartStore";
import { SubscriptionDiscountField } from "./SubscriptionDiscountField";
import type { SubscriptionDiscountPreview } from "../types/subscription.types";
import {
  cbox,
  cboxHead,
  checkoutCta,
  checkoutError,
  checkoutForm,
  checkoutHead,
  checkoutLayout,
  checkoutLegal,
  checkoutLines,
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
  fldSelectLabel,
  fldSelectRoot,
  fldSelectTrigger,
  payOpt,
  payOptActive,
  payOptNote,
  payOptTitle,
  payOptions,
  stripePayCta,
  stripePayForm,
  checkoutSuccessLayout,
} from "@/styles/checkoutChrome";
import { checkoutCrumbsList, collectionHeadFlush, crumbs, pageTitle } from "@/styles/shopChrome";
import { pageContainer } from "@/styles/siteChrome";

/** The saved-address choice that means "type a new address". */

import {
  beginSubscriptionCheckout,
  getSubscriptionConsent,
  getMySubscription,
  listSubscriptionDeliveryMethods,
  listSubscriptionPlans,
  previewSubscriptionDiscount,
  readSubscriptionCheckout,
  registerSubscription,
  type SubscriptionCheckoutView,
} from "../api/subscription.api";
import { acceptedCardsLine } from "@/features/checkout/utils/acceptedCards";
import { subscriptionKeys } from "../api/subscription.keys";
import { needsNoCardForm, publishableKeyOf, websiteCanCollectPayment } from "../utils/cardSetup";
import { cardFailureNotice } from "../utils/cardFailure";
import { disclosureOutdated, isSubscriptionFeatureDisabled, openSignupLimit, pendingSignup, planPriceChanged } from "../utils/subscriptionErrors";
import {
  activeRegistrationConsent,
  buildRegisterBody,
  registrationFingerprint,
  registrationIdempotencyKey,
  replaceRegistrationIdempotencyKey,
} from "../utils/subscriptionRules";
import { SubscriptionCheckoutSuccess } from "./SubscriptionCheckoutSuccess";
import { SubscriptionMonthlyTracker } from "./SubscriptionMonthlyTracker";
import {
  beginCheckoutBody,
  gatewayPaymentPage,
  lockedCheckoutAddress,
  shouldBeginSubscriptionCheckout,
  subscriptionCheckoutPath,
  subscriptionCheckoutResultCopy,
  subscriptionCheckoutSucceeded,
  subscriptionDeliveryChoices,
  subscriptionPayToday,
} from "../utils/subscriptionCheckout";
import { clearGatewayReturn, gatewayReturnUrl, goToGatewayPage, readGatewayReturn } from "../utils/gatewayPage";
import {
  SubscriptionErrorNotice,
  SubscriptionSignupGate,
  SubscriptionsNotOffered,
  type SubscriptionSignupContext,
} from "./SubscriptionStates";
import { BusyLabel } from "@/components/ui/BusyContent";
import { SizedImage } from "@/components/ui/SizedImage";
import { SubscriptionBoxMark } from "./SubscriptionBoxMark";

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
        // Our own words in a toast; a line by the button too unless Stripe's card field
        // already shows the reason (declines), so it is never said twice (U95, U110).
        const notice = cardFailureNotice(result.error, "payment");
        if (notice) {
          toastFailure(t(notice.message), { inline: notice.inline });
          if (notice.inline) setError(t(notice.message));
        }
        return;
      }
      await onConfirmed();
    } catch (err) {
      const message = getUserFacingErrorMessage(err, t("subs.checkout.paymentNotConfirmed"), t);
      toastFailure(message, { inline: true });
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${stripePayForm} mt-4 flex flex-col`}>
      {formReady ? null : <p className="m-0 text-body-sm text-[#6E5A50]" role="status">{t("subs.card.formLoading")}</p>}
      <PaymentElement
        options={countryCode ? { defaultValues: { billingDetails: { address: { country: countryCode } } } } : undefined}
        onReady={() => setFormReady(true)}
      />
      {error ? <p className={checkoutError} role="alert">{error}</p> : null}
      <button aria-busy={Boolean(busy) || undefined} type="button" className={`${checkoutCta} ${stripePayCta}`} disabled={!stripe || !elements || busy} onClick={() => void confirm()}>
        <span><BusyLabel busy={Boolean(busy)} status={t("subs.checkout.processing")}>{t("subs.checkout.payToday")}</BusyLabel></span>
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

/**
 * U119: the shopper has an unpaid sign-up for another plan that can't be replaced right now (its
 * payment went through or is in flight): which plan, until when, and a way to finish it.
 */
function OpenSignupNotice({ open }: { open: NonNullable<ReturnType<typeof openSignupLimit>> }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const plan = open.planName ?? open.planCode;
  const until = open.expiresAt
    ? new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone }).format(new Date(open.expiresAt))
    : null;
  return (
    <div className={`${checkoutError} flex flex-col gap-2`} role="alert">
      <p className="m-0">
        {until ? t("subs.checkout.openSignupUntil", { plan, until }) : t("subs.checkout.openSignup", { plan })}
      </p>
      <LocaleLink
        href={`/subscriptions/${encodeURIComponent(open.planCode)}/checkout?agreement=${encodeURIComponent(open.subscriptionId)}`}
        className="w-fit font-semibold underline underline-offset-2"
      >
        {t("subs.checkout.finishOpenSignup", { plan })}
      </LocaleLink>
    </div>
  );
}

function SubscriptionCheckout({ planCode, context }: { planCode: string; context: SubscriptionSignupContext }) {
  const t = useShopCopy();
  // The brand's own Terms and Privacy pages (Sapil's differ from Swiss Arabian's).
  // The market's published policies (UAE-G457); one it does not publish is named, not linked.
  const policies = usePolicyLinks();
  // Keeps the page language on every navigation (/ar/subscriptions → /ar/subscriptions/CODE).
  const router = useLocaleRouter();
  const pathname = usePathname();
  const authed = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const { market, settings, programName } = context;
  const zoneCode = market.zoneCode;
  const checkoutZoneId = market.zoneId;
  const countryCode = market.countryCode;
  // The market country's regions from the backend (admin Settings → Address regions).
  const regionSet = useRegionSet(countryCode);
  const plans = useApiQuery(subscriptionKeys.plans(zoneCode), () => listSubscriptionPlans(zoneCode));
  // Legal texts are filled by the server for this market and plan (their keys name the plan's name
  // and price); the hash of each text as shown goes back with the acceptance.
  const consent = useApiQuery(subscriptionKeys.consent(zoneCode, "", "REGISTRATION", planCode), () =>
    getSubscriptionConsent(zoneCode, "REGISTRATION", planCode),
  );
  // Key terms shown before sign-up (decision 7): the market's published DISCLOSURE notice, if any.
  const disclosure = useApiQuery(subscriptionKeys.consent(zoneCode, "", "DISCLOSURE", planCode), () =>
    getSubscriptionConsent(zoneCode, "DISCLOSURE", planCode),
  );
  const addresses = useApiQuery(["subscription-checkout", "addresses"], listCustomerAddresses, { enabled: authed });
  const plan = (plans.data ?? []).find((item) => item.planCode === planCode) ?? null;
  // The subscription agreement holds the card authorisation (2026-11-30): one document, one tick,
  // sent at sign-up and again at the payment step, where it is recorded with the card.
  const activeConsent = activeRegistrationConsent(consent.data);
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
  // D170: back from the gateway's own payment page. The page's usual reading of the checkout asks
  // the backend, which reads the payment from the gateway; only the marker is dropped here.
  useEffect(() => {
    if (readGatewayReturn(window.location.search)?.kind === "checkout") clearGatewayReturn();
  }, []);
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
  const [shipping, setShippingFields] = useState<AddressFields>(EMPTY_ADDRESS);
  // The country's address-format parts (UAE-G827), joined into the address lines when it is saved.
  const addressParts = useAddressParts(shipping, regionSet?.format);
  const shippingParts = addressParts.parts;
  const setShipping: typeof setShippingFields = (next) => {
    // A whole other address: the parts typed for the one before it would be saved instead.
    if (typeof next !== "function") addressParts.reset();
    setShippingFields(next);
  };
  // U76: a customer with saved addresses starts on their default one, not on "Add a new address".
  const [preselectedSaved, setPreselectedSaved] = useState(false);
  // The shopper is in the delivery fields: a saved address arriving late no longer replaces them.
  const [typedAddress, setTypedAddress] = useState(false);
  const typeAddress = (update: Partial<AddressFields>) => {
    setTypedAddress(true);
    // A saved address that is being completed stays the chosen one.
    if (!toCorrect) setSelectedAddressId("");
    setShipping((prev) => ({ ...prev, ...update }));
  };
  const hasOwnText = useShopHasOwnText();
  const formRef = useRef<HTMLFormElement | null>(null);
  /** What to correct in the delivery fields, by form name. */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<SubscriptionCheckoutView | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [filledLock, setFilledLock] = useState<string | null>(null);
  const [filledEmail, setFilledEmail] = useState(false);
  // J9 (2026-12-01): a subscription discount code checked before sign-up; sent with it.
  const [discount, setDiscountState] = useState<SubscriptionDiscountPreview | null>(null);
  // U161: an applied code is kept for this tab (per plan), so a reload does not drop it.
  const discountKey = `sa-sub-discount:${planCode}`;
  function setDiscount(next: SubscriptionDiscountPreview | null) {
    setDiscountState(next);
    if (next) sessionStorage.setItem(discountKey, next.code);
    else sessionStorage.removeItem(discountKey);
  }
  // J9: the bag is not part of a subscription; its items wait for their own checkout.
  const bagCount = useCartStore((state) => state.itemCount());
  const posted = useRef(false);
  const opening = useRef(false);
  const orderImage = plan?.imageUrl?.trim() || savedAgreement.data?.imageUrl?.trim() || null;
  // The shopper's delivery choice, or the first available method by default.
  const activeDeliveryId = selectedDeliveryId ?? deliveryMethods[0]?.zoneDeliveryMethodId ?? null;
  const selectedMethod = deliveryMethods.find((method) => method.zoneDeliveryMethodId === activeDeliveryId) ?? null;

  // U161: the code applied before a reload is checked again (it may have ended meanwhile).
  useEffect(() => {
    if (!authed || agreementId || discount) return;
    const stored = sessionStorage.getItem(discountKey);
    if (!stored) return;
    let cancelled = false;
    previewSubscriptionDiscount({ zoneCode, planCode, code: stored })
      .then((preview) => {
        if (!cancelled) setDiscountState(preview);
      })
      .catch(() => {
        if (!cancelled) sessionStorage.removeItem(discountKey);
      });
    return () => {
      cancelled = true;
    };
    // Once per page: a later change of code goes through the field.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed, agreementId]);
  // Once the sign-up exists its code is fixed: the first box's discount is the server's (claimed
  // month), else the code's terms; before it, the applied code's preview.
  const signedUp = Boolean(agreementId);
  const savedDiscount = savedAgreement.data?.discount ?? null;
  const discountCode = signedUp ? (savedDiscount?.code ?? null) : (discount?.code ?? null);
  const discountBoxes = signedUp ? (savedDiscount?.boxCount ?? 0) : (discount?.boxCount ?? 0);
  const firstBoxDiscount = checkout?.discountAmount ?? (signedUp ? null : (discount?.boxDiscount ?? null));
  const amounts = checkout
    ? subscriptionPayToday(checkout, t, firstBoxDiscount)
    : plan
      ? subscriptionPayToday({
          currencyCode: plan.currencyCode,
          amount: plan.amount,
          shippingAmount: plan.shippingAmount ?? "0.00",
          monthlyTotal: plan.monthlyTotal ?? plan.amount,
        }, t, firstBoxDiscount)
      : null;
  // The market payment account's provider and key, used as the backend gives them.
  const providerSupported = checkout ? websiteCanCollectPayment(checkout) : true;
  // The provider confirms on the server (test payment): no card form, no card brands. Before the
  // sign-up exists the market's settings say it; afterwards the sign-up's own checkout does.
  const noCardForm = needsNoCardForm(checkout ?? settings);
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
          consentTextVersion: activeConsent?.version ?? "",
          consentTextHash: activeConsent?.textHash ?? "",
          recurringUseAccepted: true,
          deliveryMethodCode: selectedMethod?.methodCode ?? "",
        });
        if (!body) return;
        posted.current = true;
        sessionStorage.setItem(postKey, "1");
        try {
          // D170: a gateway that takes the first payment on its own page sends the shopper back
          // here; this page then reads the payment from the gateway.
          view = await beginSubscriptionCheckout(id, { ...body, returnUrl: gatewayReturnUrl("checkout") });
        } catch (err) {
          posted.current = false;
          sessionStorage.removeItem(postKey);
          throw err;
        }
      }
      setCheckout(view);
      if (subscriptionCheckoutSucceeded(view)) await savedAgreement.refetch();
      // D170: the shopper's own submit, on a gateway that takes the payment on its own page: go
      // there (a page load that only reads the checkout never leaves it).
      const gatewayPage = allowBegin ? gatewayPaymentPage(view) : null;
      if (gatewayPage && !goToGatewayPage(gatewayPage)) setFailure({ error: null, fallback: t("subs.payment.providerUnavailable") });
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
    router.replace(subscriptionCheckoutPath(planCode, pending.subscriptionId), { scroll: false });
    return true;
  }

  async function registerAndPay() {
    if (!plan || !activeConsent || !disclosure.isSuccess || busy || !accepted) return;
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
        if (!addressId || toCorrect) {
          const lines = addressLines(shipping, shippingParts);
          if (!lines.address1 || !shipping.fullName) {
            setFailure({ error: null, fallback: t("subs.checkout.chooseAddress") });
            return;
          }
          const [firstName = "", ...rest] = shipping.fullName.trim().split(/\s+/);
          const typed = {
            firstName,
            lastName: rest.join(" ") || firstName,
            address1: lines.address1,
            address2: lines.address2 || null,
            city: lines.city,
            province: shipping.emirate,
            postalCode: shipping.postalCode,
            countryCode,
            phone: shipping.phone,
          };
          if (toCorrect) {
            // The chosen address itself is completed (point 785), never a second one beside it.
            await updateCustomerAddress(toCorrect, typed);
            void addresses.refetch();
          } else {
            const createdAddress = await createCustomerAddress({
              type: "SHIPPING",
              ...typed,
              ...(checkoutZoneId ? { zoneId: checkoutZoneId } : {}),
            });
            addressId = createdAddress.id;
          }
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
          planVersionNumber: plan?.versionNumber ?? null,
          allowedVariantIds: variantIds,
          queueLimit: settings.queueLimit,
          discountCode: discount?.code ?? null,
        });
        try {
          const fingerprint = registrationFingerprint(body);
          let created = await registerSubscription(body, registrationIdempotencyKey(fingerprint, sessionStorage));
          // F62: the key is kept for this tab so a double submit can't make two sign-ups, and a
          // replay returns that earlier sign-up as it is now. One that is no longer open (it
          // expired, was replaced or cancelled, or was paid) is not the sign-up being asked for:
          // a new key starts it.
          if (created.status !== "PENDING_ACTIVATION") {
            created = await registerSubscription(body, replaceRegistrationIdempotencyKey(fingerprint, sessionStorage));
          }
          id = created.id;
          sessionStorage.setItem(`sa-sub-agreement:${planCode}`, id);
          setCreatedAgreementId(id);
          // The sign-up holds its code now.
          sessionStorage.removeItem(discountKey);
          // Opened from a link to an earlier sign-up that has closed: the address now names this
          // one, so a refresh continues it instead of the closed one.
          if (linkedAgreementId && linkedAgreementId !== id) router.replace(subscriptionCheckoutPath(planCode, id), { scroll: false });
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
      // D53: the price changed since the page loaded: show the new one before they try again.
      if (planPriceChanged(err)) void plans.refetch();
      setFailure({ error: err, fallback: t("subs.checkout.startFailed") });
      const open = openSignupLimit(err);
      // U115: a failed action is also a toast; the line (with the link to the open sign-up) stays.
      toastFailure(
        open
          ? t("subs.checkout.openSignup", { plan: open.planName ?? open.planCode })
          : getUserFacingErrorMessage(err, t("subs.checkout.startFailed"), t),
        { inline: true },
      );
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

  /** A saved address as the delivery fields: the rule every checkout shares (D146). */
  const addressFields = (address: StorefrontCustomerAddressView): AddressFields => {
    const fields = savedAccountAddressFields(address, regionSet);
    // The account's name or phone only where the address has none, as in the bag's checkout.
    return { ...fields, fullName: fields.fullName || user?.fullName || "", phone: fields.phone || user?.phoneE164 || "" };
  };

  function applyPlace(parsed: ParsedStreetAddress) {
    addressParts.keepLines();
    const set = regionSetFor(regionSet, parsed.countryCode || countryCode);
    setShipping((prev) => ({
      ...prev,
      address1: parsed.address1 || prev.address1,
      address2: parsed.address2 || prev.address2,
      city: parsed.city || prev.city,
      emirate: matchCountryRegion(set, parsed.province, parsed.city) || parsed.province || prev.emirate,
      postalCode: parsed.postalCode || prev.postalCode,
    }));
  }

  const savedRows = addresses.data ?? [];
  // A subscription goes to the market's own country: its delivery methods are asked for that one, a
  // new address is saved in it and the backend refuses another (point 780).
  const addressChoices = deliverableAddresses(savedRows, [countryCode]);
  // A chosen saved address is shown as it is; the fields are for a new address.
  const selectedSaved = selectedAddressId ? addressChoices.find((address) => address.id === selectedAddressId) ?? null : null;
  // One the form would not take as it is opens its fields, with what to correct (point 785).
  const toCorrect =
    selectedSaved && savedAddressIncomplete(addressFields(selectedSaved), regionSet) ? selectedSaved.id : null;
  const shownSaved = toCorrect ? null : selectedSaved;
  const lockedAddress = savedRows.find((address) => address.id === addressLock.addressId);
  const profileEmail = user?.email.includes("@") ? user.email : "";
  if (lockedAddress && filledLock !== lockedAddress.id) {
    setFilledLock(lockedAddress.id);
    setShipping(addressFields(lockedAddress));
  }
  if (
    !preselectedSaved &&
    !typedAddress &&
    !addressLock.locked &&
    addressChoices.length > 0 &&
    selectedAddressId === "" &&
    !shipping.address1.trim()
  ) {
    const pick = addressChoices[0]!;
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

  // What to correct is said under each field as soon as such an address opens, and goes once it is right.
  useEffect(() => {
    const form = formRef.current;
    if (!form || (!toCorrect && !hasFieldErrors)) return;
    const said = deliveryFieldMessages(form, t, hasOwnText);
    setFieldErrors((prev) =>
      Object.fromEntries(said.filter(({ name }) => toCorrect || prev[name]).map(({ name, text }) => [name, text])),
    );
  }, [toCorrect, hasFieldErrors, shipping, shippingParts, regionSet, t, hasOwnText]);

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
          </header>
          {checkout && subscriptionCheckoutSucceeded(checkout) ? (
            <div className={checkoutSuccessLayout}>
              <SubscriptionCheckoutSuccess
                planName={plan?.name ?? planCode}
                currencyCode={checkout.currencyCode}
                monthlyTotal={checkout.monthlyTotal}
                nextChargeAmount={savedAgreement.data?.nextCharge?.amount ?? null}
                nextBillingAt={savedAgreement.data?.status === "ACTIVE" ? savedAgreement.data.nextBillingAt : null}
                subscriptionId={checkout.subscriptionId}
                orderState={checkout.orderState}
                orderNumber={checkout.orderNumber}
                orderId={checkout.orderId}
                customerState={checkout.customerState}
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
                {/* Today's amount (a discount code's first box costs less), as in the summary below. */}
                {amounts?.payToday ?? summaryTotal}
                <i className={checkoutSummaryChevron} aria-hidden="true" />
              </span>
            </button>
            <GooglePlacesProvider>
              <form
                ref={formRef}
                className={checkoutForm}
                noValidate
                onFocus={(event) => {
                  if (touchedFieldFor(event.target.getAttribute("name"))?.startsWith("shipping.")) setTypedAddress(true);
                }}
                onSubmit={(event) => {
                  event.preventDefault();
                  const said = deliveryFieldMessages(event.currentTarget, t, hasOwnText);
                  setFieldErrors(Object.fromEntries(said.map(({ name, text }) => [name, text])));
                  if (said[0]) {
                    fieldControl(event.currentTarget, said[0].name)?.focus();
                    return;
                  }
                  if (!event.currentTarget.reportValidity()) return;
                  void registerAndPay();
                }}
              >
                <CheckoutContact email={email} onEmail={setEmail} />
                <FieldErrorsProvider errors={fieldErrors}>
                <CheckoutDelivery
                  shipping={shipping}
                  bind={(field) => ({
                    value: shipping[field] ?? "",
                    onChange: (event) => {
                      if (field === "address2") addressParts.keepLines();
                      typeAddress({ [field]: field === "postalCode" ? latinDigits(event.target.value) : event.target.value });
                    },
                  })}
                  onRegion={(emirate) => typeAddress({ emirate })}
                  // Not a sign of typing: the phone field also corrects the account's number by itself.
                  onPhone={(phone) => { if (!toCorrect) setSelectedAddressId(""); setShipping((prev) => ({ ...prev, phone })); }}
                  onAddress1={(address1) => { addressParts.keepLines(); typeAddress({ address1 }); }}
                  onPlace={applyPlace}
                  onTown={(town) => typeAddress(townFields(town))}
                  countryCode={countryCode}
                  regionSet={regionSet}
                  rules={checkoutFieldRules(null, { countryCode, severalCountries: false, format: regionSet?.format })}
                  parts={shippingParts}
                  onPart={(key, value) => {
                    // The parts make the lines from now on, so the old second line goes.
                    typeAddress(addressParts.fromLines ? { address2: "" } : {});
                    addressParts.setPart(key, value);
                  }}
                  savedAddress={shownSaved ? <SavedAddressSummary address={addressFields(shownSaved)} countryCode={countryCode} /> : undefined}
                  addressPicker={!addressLock.locked ? (
                    <SavedAddressPicker
                      choices={addressChoices}
                      value={selectedAddressId || NEW_ADDRESS_CHOICE}
                      onChoose={(id) => {
                        const chosen = id === NEW_ADDRESS_CHOICE ? "" : id;
                        setSelectedAddressId(chosen);
                        setFieldErrors({});
                        const address = addressChoices.find((item) => item.id === chosen);
                        setShipping(address ? addressFields(address) : EMPTY_ADDRESS);
                      }}
                      className={`${fldSelectRoot} col-span-full`}
                      labelClassName={fldSelectLabel}
                      triggerClassName={fldSelectTrigger}
                    />
                  ) : null}
                />
                </FieldErrorsProvider>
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
                        {/* UAE-G1230: the cards the market's card method takes, named by the backend's card
                            catalogue; no fixed card list. */}
                        {noCardForm ? (
                          <span className={payOptNote}>{t("subs.checkout.noCardForm")}</span>
                        ) : acceptedCardsLine(checkout, t("checkout.pay.cardSeparator")) ? (
                          <span className={payOptNote}>{acceptedCardsLine(checkout, t("checkout.pay.cardSeparator"))}</span>
                        ) : null}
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
                  {/* U74: the agreement before the card form, one sentence with the document as the link. It
                      holds the card authorisation, so one tick covers both (2026-11-30). */}
                  <div className="flex flex-col gap-3 rounded-[14px] border border-[#E6DCCB] bg-white p-4">
                    {activeConsent ? (
                      <ConsentItem
                        title={t("subs.checkout.agreementTitle")}
                        agreeText={
                          // J9: a discount code's boxes cost less; the agreement says so, then the full monthly charge.
                          amounts?.discount && discountBoxes > 0
                            ? t("subs.checkout.agreementAgreeChargesDiscount", {
                                count: discountBoxes,
                                discounted: amounts.payToday,
                                amount: summaryTotal,
                                ...linkSlots(["doc"]),
                              })
                            : t("subs.checkout.agreementAgreeCharges", { amount: summaryTotal, ...linkSlots(["doc"]) })
                        }
                        docLabel={t("subs.checkout.agreementDoc")}
                        text={activeConsent.text}
                        textLanguage={activeConsent.textLanguage}
                        checked={accepted}
                        onChange={setAccepted}
                        // U123: once the payment step is open the tick is recorded with the card;
                        // an unticked box above a live card form read as "not agreed yet".
                        locked={Boolean(checkout?.clientSecret)}
                      />
                    ) : consent.isSuccess ? (
                      <p className={checkoutError} role="alert">{t("subs.plan.consentMissing")}</p>
                    ) : null}
                    <p className="m-0 text-caption leading-[1.5] text-[#5A463C]">
                      <TextWithLinks
                        text={t("subs.checkout.termsAgree", linkSlots(["terms", "privacy"]))}
                        links={{
                          terms: policies.TERMS ? (
                            <LocaleLink href={policies.TERMS} target="_blank" className="font-medium text-[#8E4636] underline underline-offset-2">
                              {t("checkout.legalTerms")}
                            </LocaleLink>
                          ) : (
                            t("checkout.legalTerms")
                          ),
                          privacy: policies.PRIVACY ? (
                            <LocaleLink href={policies.PRIVACY} target="_blank" className="font-medium text-[#8E4636] underline underline-offset-2">
                              {t("checkout.legalPrivacy")}
                            </LocaleLink>
                          ) : (
                            t("checkout.legalPrivacy")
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
                {failure && openSignupLimit(failure.error) ? (
                  <OpenSignupNotice open={openSignupLimit(failure.error)!} />
                ) : failure ? (
                  <SubscriptionErrorNotice error={failure.error} fallback={failure.fallback} />
                ) : null}
                {checkout ? <p role="status">{subscriptionCheckoutResultCopy(checkout, t)}</p> : null}
                {!checkout?.clientSecret ? (
                  <button aria-busy={Boolean(busy) || undefined} type="submit" className={checkoutCta} disabled={busy || !selectedMethod || !accepted || !activeConsent || !disclosure.isSuccess || !providerSupported}>
                    <span><BusyLabel busy={Boolean(busy)} status={t("subs.checkout.starting")}>{t("subs.checkout.continue")}</BusyLabel></span>
                  </button>
                ) : null}
                {!checkout?.clientSecret && !busy && continueBlockers.length > 0 ? (
                  <ul className="m-0 flex list-disc flex-col gap-1 ps-5 text-label text-[#8E4636]" role="status" aria-label={t("subs.checkout.stillNeeded")}>
                    {continueBlockers.map((line) => <li key={line}>{line}</li>)}
                  </ul>
                ) : null}
                <p className={checkoutLegal}>{t(amounts?.discount ? "subs.checkout.legalDiscount" : "subs.checkout.legal")}</p>
              </form>
            </GooglePlacesProvider>
            <aside className={`${checkoutSummary} ${summaryOpen ? checkoutSummaryOpen : ""}`} id="checkout-summary" aria-label={t("orders.summary")}>
              <h2>{t("subs.checkout.yourOrder")}</h2>
              <div className={checkoutLines}>
                {/* The same line as a product in the shop checkout (owner, 2026-12-01). */}
                <article className={coline}>
                  <div className={colineMedia}>
                    {orderImage ? (
                      <SizedImage width={76} src={orderImage} alt="" />
                    ) : (
                      <SubscriptionBoxMark />
                    )}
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
              <SubscriptionDiscountField
                zoneCode={zoneCode}
                planCode={planCode}
                authed={authed}
                applied={discount}
                signedUp={signedUp}
                signedUpCode={savedDiscount?.code ?? null}
                onChange={setDiscount}
              />
              <dl className={checkoutTotals}>
                <div><dt>{t("subs.checkout.subscription")}</dt><dd>{amounts?.subscription ?? ""}</dd></div>
                {amounts?.discount && discountCode ? (
                  <div><dt>{t("subs.discount.line", { code: discountCode })}</dt><dd className="whitespace-nowrap" dir="ltr">{amounts.discount}</dd></div>
                ) : null}
                <div><dt>{t("orders.shipping")}</dt><dd>{amounts?.shipping ?? ""}</dd></div>
                <div className={checkoutTotalsLine}><dt>{t("subs.checkout.payToday")}</dt><dd>{amounts?.payToday ?? ""}</dd></div>
              </dl>
              {amounts?.discount && discountBoxes > 0 ? (
                <p className="m-0 mb-3 mt-2 text-label leading-[1.5] text-[#5A463C]" data-discount-then="">
                  {t("subs.discount.then", { count: discountBoxes, discounted: amounts.payToday, full: amounts.monthly })}
                </p>
              ) : null}
              {bagCount > 0 ? (
                <p className="m-0 mb-3 mt-2 text-label leading-[1.5] text-[#5A463C]" role="note">{t("subs.checkout.bagSaved", { count: bagCount })}</p>
              ) : null}
            </aside>
          </div>
          )}
        </div>
      </section>
    </div>
  );
}
