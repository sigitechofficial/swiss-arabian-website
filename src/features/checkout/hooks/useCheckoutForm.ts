"use client";

import { useEarlyContact } from "./useEarlyContact";
import { useResumeHeldBag } from "./useResumeHeldBag";
import { checkoutContactEmail } from "../utils/checkoutEmail";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { listCustomerAddresses } from "@/features/account/api/customerAccount.service";
import { addItemOptimistic } from "@/features/cart/api/optimisticCart";
import { useBagLocked } from "@/features/cart/utils/bagLock";
import { type CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { railSourceOf, useBagAddOnsState } from "@/features/merchandising";
import {
  amountPayableFrom,
  payableRoundingFrom,
  checkoutQuoteSnapshot,
  shippingDiscountAmount,
  storeCreditAppliedFrom,
  visibleGiftCards,
} from "@/features/promotions";
import { useEarnPreview } from "@/features/loyalty/hooks/useEarnPreview";
import { useHydrated } from "@/hooks/useHydrated";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCartStore } from "@/stores/useCartStore";
import {
  matchCountryRegion,
  normalizeCountryCode,
  regionSetFor,
  type CountryRegionSet,
} from "@/features/account/utils/addressRegions";
import { useRegionSet } from "@/features/account/hooks/useRegionSet";
import { useMarket } from "@/providers/MarketProvider";
import { useDestinationCountries } from "@/features/markets/hooks/useDestinationCountries";
import {
  readEmployeeCheckout,
  staffDiscountPaymentBlocked,
} from "@/features/employeeBenefits/types/employeeCheckout";
import type { ParsedStreetAddress } from "@/lib/google/parseGooglePlace";
import { trackPromotion } from "@/features/promotions/utils/promotionAnalytics";
import { env } from "@/lib/config/env";
import { usePayState } from "./usePayState";
import { checkoutDelivery } from "../utils/checkoutDelivery";
import { useCheckout } from "./useCheckout";
import { useDeliveryPlace } from "./useDeliveryPlace";
import { useShopHasOwnText } from "@/lib/i18n/ShopLocaleProvider";
import { useTabbyPrescore } from "./useTabbyPrescore";
import { useTabbyLang } from "./useTabbyLang";
import { isTabbyPaymentMethod } from "../utils/tabby";
import { useTamaraPrecheck } from "./useTamaraPrecheck";
import { isTamaraPaymentMethod } from "../utils/tamara";
import type { AddressFields } from "../utils/addressSnapshot";
import { useAddressParts } from "./useAddressParts";
import type { AddressPartKey } from "@/features/account/utils/addressRegions";
import {
  fillAddress,
  holdsSavedAddress,
  NEW_ADDRESS_CHOICE,
  savedAccountAddressFields,
  savedAddressFields,
  touchedFieldFor,
  type TouchedField,
} from "../utils/checkoutPrefill";
import { deliverableAddresses } from "../utils/deliverableAddresses";
import { savedAddressIncomplete } from "../utils/savedAddressComplete";
import { checkoutWarningMessages } from "../utils/checkoutIssues";
import { isStripePaymentMethod, usesInlineCardForm } from "../utils/methodLabels";
import type { CheckoutTestData } from "../utils/checkoutTestData";
import { questionSetKey, reconcileAnswers } from "../utils/checkoutQuestions";
import { deliveryFieldMessages, fieldControl, fieldLabel, formFieldProblems, problemText } from "../utils/fieldErrors";
import { CHECKOUT_FORM_ID } from "../context/WalletOrderPlacement";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { latinDigits } from "@/features/account/utils/addressFormats";
import { checkoutFieldRules, missingFromSavedAddress } from "../utils/checkoutFields";
import type { CheckoutAnswers, CheckoutMarketing, CheckoutMarketingChannel, CheckoutQuestion } from "../types/checkout";

const NO_QUESTIONS: CheckoutQuestion[] = [];
const NO_BOXES: CheckoutMarketing["boxes"] = [];

export const EMPTY_ADDRESS: AddressFields = {
  fullName: "",
  company: "",
  phone: "",
  address1: "",
  address2: "",
  city: "",
  emirate: "",
  postalCode: "",
};

/**
 * Fills the form from a map result. Its region is matched against the market country's list (the
 * backend's); a result in another country keeps its region as written.
 */
export function applyGooglePlace(
  setter: (update: (prev: AddressFields) => AddressFields) => void,
  parsed: ParsedStreetAddress,
  regionSet: CountryRegionSet | null,
) {
  const set = regionSetFor(regionSet, parsed.countryCode || regionSet?.countryCode);
  setter((prev) => ({
    ...prev,
    address1: parsed.address1 || prev.address1,
    address2: parsed.address2 || prev.address2,
    city: parsed.city || prev.city,
    emirate:
      matchCountryRegion(set, parsed.province, parsed.city) ||
      parsed.province ||
      prev.emirate,
    postalCode: parsed.postalCode || prev.postalCode,
  }));
}

/**
 * Everything the checkout page holds besides its markup: the shopper's contact
 * and addresses (prefilled from the signed-in profile), the bag lines that are
 * part of the session, the server quote (totals, promotions, gift cards),
 * Tabby pre-scoring, and the submit handler. Shared by every brand's checkout;
 * every number comes from the checkout API.
 */
export function useCheckoutForm() {
  const hydrated = useHydrated();
  const lines = useCartStore((s) => s.lines);
  const cartCurrency = useCartStore((s) => s.totals?.currency);
  const cartPromotions = useCartStore((s) => s.promotions);
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  // A market that delivers to several countries (Global) asks where the order goes (UAE-G825):
  // the shopper's choice, else the country of the address last given for this bag, else that of the
  // saved address the form was filled with, else the visitor's own country when the market delivers
  // there; none otherwise (the shopper chooses).
  const { destinations, startCountry, deliveryKnown } = useDestinationCountries();
  const [chosenDestination, setChosenDestination] = useState<string | null>(null);
  const [savedDestination, setSavedDestination] = useState<string | null>(null);
  const [filledDestination, setFilledDestination] = useState<string | null>(null);
  const destination = destinations
    ? [chosenDestination, savedDestination, filledDestination, startCountry].find(
        (code): code is string => Boolean(code) && destinations.includes(code as string),
      ) ?? null
    : null;
  // An unpaid order holds the bag (shopper came back without paying): the
  // platform releases it and the bag comes back first.
  const resumingPayment = useResumeHeldBag();
  const checkout = useCheckout({
    destination,
    destinationRequired: Boolean(destinations),
    resumingBag: resumingPayment,
  });
  const lastGivenCountry = normalizeCountryCode(checkout.session?.savedAddress?.shipping?.countryCode);
  if (lastGivenCountry && lastGivenCountry !== savedDestination) setSavedDestination(lastGivenCountry);
  // The market's "Don't miss this" rail for this bag: pinned, bought together, add-ons (QA-70).
  const { products: dontMissRail, sections: dontMissSections, loading: missThisLoading } = useBagAddOnsState({ placement: "checkout" });
  const { catalogContext } = useMarket();
  // The market's country (the checkout session's when the market is not loaded yet); empty while
  // neither is known — the session then keeps its own market's country (never a default one).
  const countryCode = destinations
    ? (destination ?? "")
    : normalizeCountryCode(catalogContext?.countryCode) ||
      normalizeCountryCode(checkout.session?.context?.countryCode) ||
      "";
  // What this market asks for (admin: Settings → Checkout). Unset, the courier's needs decide: a
  // market that ships across borders needs the postcode wherever the destination country has one
  // (UAE-G825); one-country markets keep it optional.
  const askedFields = checkout.session?.fields;
  const severalCountries = Boolean(destinations);
  // The market country's regions from the backend (admin Settings → Address regions).
  const regionSet = useRegionSet(countryCode);
  const addressFormat = regionSet?.format;
  const fieldRules = useMemo(
    () => checkoutFieldRules(askedFields, { countryCode, severalCountries, format: addressFormat }),
    [askedFields, countryCode, severalCountries, addressFormat],
  );
  const [formCountry, setFormCountry] = useState(countryCode);
  // Test sites only: one click fills the guest form for a test order. The test addresses load on
  // test sites only (their own chunk), so production pages never carry them.
  const testSite = env.appEnv !== "production" && !isAuthenticated;
  const testDataQuery = useQuery({
    queryKey: ["checkout", "test-data", countryCode],
    queryFn: async (): Promise<CheckoutTestData | null> =>
      (await import("../utils/checkoutTestData")).checkoutTestDataFor({
        appEnv: env.appEnv,
        isAuthenticated,
        countryCode,
      }),
    enabled: testSite,
    staleTime: Infinity,
  });
  const testData = testSite ? (testDataQuery.data ?? null) : null;

  const [email, setEmail] = useState("");
  const [shipping, setShipping] = useState<AddressFields>(EMPTY_ADDRESS);
  const [billing, setBilling] = useState<AddressFields>(EMPTY_ADDRESS);
  // The country's own address fields (UAE-G827: Kuwait's area, block, street…) of both addresses.
  const deliveryParts = useAddressParts(shipping, addressFormat);
  const billToParts = useAddressParts(billing, addressFormat);
  const { parts: shippingParts, reset: resetShippingParts } = deliveryParts;
  const { parts: billingParts, reset: resetBillingParts } = billToParts;
  const [billingSame, setBillingSame] = useState(true);
  const [summaryOpen, setSummaryOpen] = useState(false);
  // Fields the shopper has been in: the form never fills them (see checkoutPrefill).
  const [touched, setTouched] = useState<ReadonlySet<TouchedField>>(() => new Set());
  useEffect(() => {
    const onFocus = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.closest("#checkout-form")) return;
      const field = touchedFieldFor(target.getAttribute("name"));
      if (!field) return;
      setTouched((prev) => (prev.has(field) ? prev : new Set(prev).add(field)));
    };
    document.addEventListener("focusin", onFocus);
    return () => document.removeEventListener("focusin", onFocus);
  }, []);
  const shippingTouched = (field: keyof AddressFields) => touched.has(`shipping.${field}`);

  /** The form is for this country now: the previous country's city, region and street go. */
  const enterCountry = useCallback((code: string) => {
    const resetLocation = (prev: AddressFields): AddressFields => ({
      ...prev,
      address1: "",
      address2: "",
      city: "",
      emirate: "",
      postalCode: "",
    });
    setFormCountry(code);
    setShipping(resetLocation);
    setBilling(resetLocation);
    resetShippingParts();
    resetBillingParts();
  }, [resetShippingParts, resetBillingParts]);
  // Header/market country changed (the new country's list loads from the backend). During render, so
  // an address filled in below for the new country comes after it and stays.
  if (formCountry !== countryCode) enterCountry(countryCode);

  const { data: savedAddresses } = useQuery({
    queryKey: ["checkout", "saved-addresses", user?.id ?? "guest"],
    queryFn: listCustomerAddresses,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });
  // The saved addresses this checkout can deliver to, the default first (D146, point 780). None while
  // the market's delivery is not loaded: a foreign address must not be filled in meanwhile.
  const addressChoices = useMemo(
    () => deliverableAddresses(savedAddresses, deliveryKnown ? (destinations ?? [countryCode]) : []),
    [savedAddresses, deliveryKnown, destinations, countryCode],
  );
  /** The checkout whose given address was filled in (below). */
  const [savedAddressFor, setSavedAddressFor] = useState<string | null>(null);
  const [chosenAddressId, setChosenAddressId] = useState<string | null>(null);
  // The shopper is in the delivery fields: from now on only their own choice changes them.
  const inAddress = (["address1", "address2", "city", "emirate", "postalCode"] as const).some(shippingTouched);
  const inDelivery = inAddress || (["fullName", "company", "phone"] as const).some(shippingTouched);
  /** A saved address as the delivery fields, whole; the account's name or phone only where it has none. */
  const wholeAddress = useCallback(
    (address: Parameters<typeof savedAccountAddressFields>[0], set: CountryRegionSet | null): AddressFields => {
      const fields = savedAccountAddressFields(address, set);
      return {
        ...fields,
        fullName: fields.fullName || user?.fullName || "",
        phone: fields.phone || user?.phoneE164 || "",
      };
    },
    [user?.fullName, user?.phoneE164],
  );
  /** One the form would not take as it is: its fields open, with what to correct (point 785). */
  const incomplete = (address: (typeof addressChoices)[number]) =>
    normalizeCountryCode(address.countryCode) === countryCode &&
    savedAddressIncomplete(wholeAddress(address, regionSet), regionSet);
  // The saved address the form holds (the default prefilled, or the one given for this bag), so
  // the chooser and its summary never show one address while another is in the form. Found before the
  // shopper is in the fields only: typing a street we know must not swap the fields for its summary.
  // One that is being corrected in its fields stays the held one.
  const [heldId, setHeldId] = useState<string | null>(null);
  const holds = (a: (typeof addressChoices)[number]) =>
    normalizeCountryCode(a.countryCode) === countryCode &&
    holdsSavedAddress(shipping, savedAccountAddressFields(a, regionSet));
  const heldAddressId =
    (addressChoices.find((a) => a.id === heldId && (holds(a) || (inDelivery && !savedAddressFor && incomplete(a)))) ??
      (inDelivery ? undefined : addressChoices.find(holds)))
      ?.id ?? null;
  if (heldAddressId && heldAddressId !== heldId) setHeldId(heldAddressId);
  // A chosen address this market does not deliver to (the market changed) is no longer chosen.
  const chosenStands =
    chosenAddressId === NEW_ADDRESS_CHOICE || addressChoices.some((a) => a.id === chosenAddressId);
  const activeAddressId = chosenStands ? chosenAddressId : heldAddressId;
  /** Fields the last Place order found incomplete, by form name, in the page's language (UAE-G883). */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  /**
   * The shopper picked a saved address (or "a new address"): the delivery fields become it. Their
   * explicit choice wins over anything filled or typed before (D146).
   */
  const chooseSavedAddress = useCallback(
    (id: string) => {
      setChosenAddressId(id);
      // What was wrong belonged to the address before.
      setFieldErrors({});
      // Parts typed for a new address would be sent instead of the chosen one's lines.
      resetShippingParts();
      if (id === NEW_ADDRESS_CHOICE) {
        setShipping((prev) => ({ ...EMPTY_ADDRESS, fullName: prev.fullName, phone: prev.phone }));
        return;
      }
      const address = addressChoices.find((a) => a.id === id);
      if (!address) return;
      // An address in another of the market's countries takes the order there.
      const country = normalizeCountryCode(address.countryCode);
      const moves = country !== countryCode;
      if (moves) {
        setChosenDestination(country);
        enterCountry(country);
      }
      setShipping(wholeAddress(address, moves ? null : regionSet));
    },
    [addressChoices, countryCode, enterCountry, regionSet, resetShippingParts, wholeAddress],
  );
  /** The shopper picked another country: the saved address of the previous one is no longer chosen. */
  const chooseDestination = useCallback((code: string) => {
    setChosenAddressId(null);
    setChosenDestination(code);
  }, []);

  if (
    shipping.emirate &&
    regionSet &&
    !regionSet.regions.includes(shipping.emirate)
  ) {
    setShipping((prev) => ({
      ...prev,
      emirate: matchCountryRegion(regionSet, prev.emirate),
    }));
  }
  if (
    billing.emirate &&
    regionSet &&
    !regionSet.regions.includes(billing.emirate)
  ) {
    setBilling((prev) => ({
      ...prev,
      emirate: matchCountryRegion(regionSet, prev.emirate),
    }));
  }

  // Prefill from the signed-in profile and default address, once per combination, whichever loads
  // first: during render rather than in an effect. A saved address goes in whole, with its own name
  // and phone (point 782), so only while the shopper is not in the delivery fields and neither chose
  // an address nor gave one for this bag; then the profile fills what is empty.
  const countryStands = Boolean(chosenDestination || savedDestination);
  const formIsTheirs = inDelivery || chosenStands || Boolean(savedAddressFor);
  const defaultAddress = formIsTheirs
    ? undefined
    : addressChoices.find((a) => !countryStands || normalizeCountryCode(a.countryCode) === countryCode);
  const prefillKey = user ? `${user.id}:${savedAddressFor ? "bag" : (defaultAddress?.id ?? "none")}` : null;
  const [prefilledFor, setPrefilledFor] = useState<string | null>(null);
  // After the shopper chose a country, the form is theirs to fill.
  if (user && prefillKey && prefillKey !== prefilledFor && !(chosenDestination && prefilledFor)) {
    setPrefilledFor(prefillKey);
    const profileEmail = user.email.includes("@") ? user.email : "";
    // A signed-in shopper's contact email is their account's (D98): it replaces anything the
    // shopper did not type here, e.g. the email an earlier checkout saved while they were a guest.
    setEmail((prev) => checkoutContactEmail({ current: prev, typed: touched.has("email"), accountEmail: profileEmail || null }));
    if (defaultAddress) {
      const country = normalizeCountryCode(defaultAddress.countryCode);
      const moves = country !== countryCode;
      setFilledDestination(country);
      if (moves) enterCountry(country);
      setHeldId(defaultAddress.id);
      setShipping(wholeAddress(defaultAddress, moves ? null : regionSet));
    } else if (!chosenStands || chosenAddressId === NEW_ADDRESS_CHOICE) {
      setShipping((prev) =>
        fillAddress(prev, { fullName: user.fullName || "", phone: user.phoneE164 || "" }, shippingTouched),
      );
    }
  }

  // The address last given at checkout for this bag (a declined card, "choose another payment
  // method", a reminder email): filled in again, over the profile's, never where the shopper is.
  const checkoutSession = checkout.session;
  const savedAddress = checkoutSession?.savedAddress ?? null;
  const savedAddressKey = savedAddress ? checkoutSession?.checkoutSessionId ?? null : null;
  // Its country first (above): changing the country empties the street and city.
  const countryTaken = !lastGivenCountry || lastGivenCountry === savedDestination;
  if (savedAddress && savedAddressKey && savedAddressKey !== savedAddressFor && countryTaken) {
    setSavedAddressFor(savedAddressKey);
    const savedEmail = savedAddress.shipping.email?.trim() ?? "";
    // The email saved with this bag's checkout, for a guest only: signed in, the account's email
    // stands (D98).
    if (savedEmail) {
      setEmail((prev) =>
        checkoutContactEmail({ current: prev, typed: touched.has("email"), accountEmail: user ? user.email : null, savedEmail }),
      );
    }
    // Whole too: nothing of an address filled in before stays beside it. Not over an address the
    // shopper chose; where they are typing one, only a missing name or phone.
    const given = savedAddressFields(savedAddress.shipping, regionSet);
    if (inAddress) {
      setShipping((prev) => fillAddress(prev, { fullName: given.fullName, phone: given.phone }, shippingTouched));
    } else if (!chosenStands) {
      setShipping((prev) => {
        // Only what the shopper typed stays beside the given address.
        const typed = fillAddress(EMPTY_ADDRESS, prev, (field) => !shippingTouched(field));
        return fillAddress(given.address1 ? typed : prev, given, shippingTouched, { replace: true });
      });
    }
    if (savedAddress.billing && !touched.has("billing")) {
      setBillingSame(false);
      setBilling((prev) =>
        fillAddress(prev, savedAddressFields(savedAddress.billing, regionSet), () => false, { replace: true }),
      );
    }
  }

  useDeliveryPlace({
    session: checkoutSession,
    ready: checkout.status === "ready",
    shipping,
    parts: shippingParts,
    countryCode,
    sendPlace: checkout.sendPlace,
  });

  const visibleLines = useMemo(
    () => (hydrated ? lines : []),
    [hydrated, lines],
  );
  // Only lines the cart API holds are part of the checkout session (a line saved
  // before the API answered, or from an older browser copy, is left out).
  const orderableLines = useMemo(
    () => visibleLines.filter((line) => line.cartItemId),
    [visibleLines],
  );
  // Last non-empty lines: the cart is cleared once the order is placed, but
  // the summary keeps showing them while payment completes.
  const [lastOrderableLines, setLastOrderableLines] = useState(orderableLines);
  if (orderableLines.length && lastOrderableLines !== orderableLines) {
    setLastOrderableLines(orderableLines);
  }
  const payingInline = Boolean(checkout.inlinePayment);
  const summaryLines = orderableLines.length
    ? orderableLines
    : payingInline || checkout.status === "submitting"
      ? lastOrderableLines
      : orderableLines;
  // A line just added has no cart id until the add answers: it is on its way, not left out
  // (tester 2026-12-12: "1 item can't be ordered online" flashed during every add on checkout).
  const leftOutCount = checkout.updating ? 0 : visibleLines.length - orderableLines.length;

  // Always show the "Don't miss this" picks. Only products with a
  // live SKU or variant can join the checkout session, so the rest stay visible
  // with a disabled add button — never added locally and silently left out.
  const inCart = new Set(visibleLines.map((l) => l.slug).filter(Boolean));
  const upsells = dontMissRail.filter((p) => !inCart.has(p.slug));
  // Nothing joins the order while it is being paid (see bagLock).
  const paying = useBagLocked();
  const canAddToOrder = (p: CatalogProduct) => !paying && Boolean(p.sku || p.variantId);
  const missThis = upsells;
  const missThisSections = dontMissSections
    .map((section) => ({ ...section, products: section.products.filter((p) => !inCart.has(p.slug)) }))
    .filter((section) => section.products.length > 0);

  const session = checkout.session;

  // The market's checkout questions. Answers are re-read from the session when
  // it first arrives and whenever the session or its questions change (a
  // rebuilt session, another market) — during render, like the profile
  // prefill, and never over anything the shopper has already entered.
  const questions = session?.questions ?? NO_QUESTIONS;
  const [answers, setAnswers] = useState<CheckoutAnswers>({});
  const questionsKey = session ? questionSetKey(session.checkoutSessionId, questions) : null;
  const [answersFor, setAnswersFor] = useState<string | null>(null);
  if (questionsKey !== null && questionsKey !== answersFor) {
    setAnswersFor(questionsKey);
    setAnswers((prev) => reconcileAnswers(questions, session?.answers, prev));
  }
  const setAnswer = (key: string, value: string) =>
    setAnswers((prev) => ({ ...prev, [key]: value }));

  // The marketing boxes (admin: Settings → Checkout): never ticked beforehand, whatever was chosen before.
  const marketingBoxes = session?.marketing?.boxes ?? NO_BOXES;
  const [marketing, setMarketing] = useState<readonly CheckoutMarketingChannel[]>([]);
  const setMarketingChoice = (channel: CheckoutMarketingChannel, ticked: boolean) =>
    setMarketing((prev) => (ticked ? [...new Set([...prev, channel])] : prev.filter((one) => one !== channel)));

  const checkoutTracked = useRef("");
  useEffect(() => {
    const id = session?.checkoutSessionId;
    if (!id || checkoutTracked.current === id) return;
    checkoutTracked.current = id;
    trackPromotion("promotion_checkout_started", {
      market: session?.context?.zoneCode ?? catalogContext?.zoneCode ?? null,
      surface: "checkout",
    });
  }, [
    session?.checkoutSessionId,
    session?.context?.zoneCode,
    catalogContext?.zoneCode,
  ]);
  const estimate = session?.totalsEstimate;
  const marketCurrency = useMarketCurrency();
  const currency = session?.currency ?? cartCurrency ?? marketCurrency;
  // Amounts come from the checkout session's quote only; null until it arrives (UAE-G461). The
  // bag's subtotal is not a total: delivery and tax are not in it.
  const subtotal = estimate ? Number(estimate.subtotal) : null;
  const { fee: shippingFee, unavailable: deliveryUnavailable } = checkoutDelivery({
    quoted: estimate?.shipping,
    options: checkout.deliveryMethods.length,
    chosen: Boolean(session?.selectedDeliveryMethod),
    status: checkout.status,
  });
  const discount = estimate ? Number(estimate.discount) : 0;
  const tax = estimate ? Number(estimate.tax) : 0;
  const total = estimate ? Number(estimate.total) : null;
  const promoSnapshot = checkoutQuoteSnapshot(session, cartPromotions);
  const shipDiscount = shippingDiscountAmount(promoSnapshot);
  const giftCards = visibleGiftCards(promoSnapshot, session?.giftCards);
  const amountPayable = amountPayableFrom(
    session ? checkoutQuoteSnapshot(session, null) : null,
    [estimate?.amountPayable],
  );
  const payableRounding = payableRoundingFrom(
    session ? checkoutQuoteSnapshot(session, null) : null,
    [estimate?.payableRounding],
  );
  const warnings = checkoutWarningMessages(session?.validationIssues);
  const earnPreview = useEarnPreview({
    checkoutSessionId: session?.checkoutSessionId,
  });

  const selectedPayment = checkout.paymentMethods.find(
    (m) => m.zonePaymentMethodId === checkout.selectedPaymentId,
  );
  // Placing the order, then paying it: Pay is busy for as long as the bag is locked.
  const submitting = checkout.status === "submitting" || paying;
  const covered = amountPayable === 0;
  const payState = usePayState();

  // Tabby pre-scoring: on entry, and again when the email, phone or total changes.
  const payLang = useTabbyLang();
  const tabbyMethod = checkout.paymentMethods.find((m) => isTabbyPaymentMethod(m));
  const tabbyPrescore = useTabbyPrescore({
    checkoutSessionId: session?.checkoutSessionId,
    enabled: Boolean(tabbyMethod) && !covered,
    email,
    phone: shipping.phone ?? "",
    total: amountPayable ?? total,
  });
  const onFieldLeft = useEarlyContact({
    checkoutSessionId: session?.checkoutSessionId,
    keepsContact: session?.keepsContact,
    email,
    phone: shipping.phone ?? "",
    countryCode,
  });
  const tabbyRejected = tabbyPrescore.state === "rejected";
  const tabbySelected = Boolean(selectedPayment && isTabbyPaymentMethod(selectedPayment));
  // Tamara pre-check: same triggers as Tabby's pre-scoring.
  const tamaraMethod = checkout.paymentMethods.find((m) => isTamaraPaymentMethod(m));
  const tamaraPrecheck = useTamaraPrecheck({
    checkoutSessionId: session?.checkoutSessionId,
    enabled: Boolean(tamaraMethod) && !covered,
    email,
    phone: shipping.phone ?? "",
    total: amountPayable ?? total,
  });
  const tamaraRejected = tamaraPrecheck.state === "rejected";
  const tamaraSelected = Boolean(selectedPayment && isTamaraPaymentMethod(selectedPayment));
  // Tabby and Tamara refuse a payment without an email, also where the market does not ask for one.
  const emailRequired = fieldRules.emailRequired || (!covered && (tabbySelected || tamaraSelected));
  // Tabby / Tamara can't take this shopper: move the selection to another method.
  const { paymentMethods, choosePayment } = checkout;
  useEffect(() => {
    const leaveTabby = tabbyRejected && tabbySelected;
    const leaveTamara = tamaraRejected && tamaraSelected;
    if (!leaveTabby && !leaveTamara) return;
    const usable = (m: (typeof paymentMethods)[number]) =>
      !(isTabbyPaymentMethod(m) && tabbyRejected) && !(isTamaraPaymentMethod(m) && tamaraRejected);
    const other = paymentMethods.find((m) => usable(m) && m.isDefault) ?? paymentMethods.find(usable);
    if (other) void choosePayment(other.zonePaymentMethodId);
  }, [tabbyRejected, tabbySelected, tamaraRejected, tamaraSelected, paymentMethods, choosePayment]);
  const staffPaymentBlocked = staffDiscountPaymentBlocked(
    readEmployeeCheckout(session?.staffPurchase ?? session?.employeeCheckout),
  );
  // A method paid in a card form on this page: Pay waits until the form has loaded, and stays off
  // when it failed (tester HIGH 1, 2026-12-12: an unpaid order was placed with no card form).
  const cardFormWaits =
    !covered && Boolean(selectedPayment && usesInlineCardForm(selectedPayment)) && payState.cardForm !== "ready";
  const canSubmit =
    checkout.status === "ready" &&
    !cardFormWaits &&
    // Never pay the old total while the bag change is being priced.
    !checkout.updating &&
    !staffPaymentBlocked &&
    // Never submit with a Tabby option Tabby has already declined.
    !(tabbyRejected && tabbySelected && !covered) &&
    // …or a Tamara option Tamara has already declined.
    !(tamaraRejected && tamaraSelected && !covered) &&
    Boolean(
      checkout.selectedDeliveryId && (covered || checkout.selectedPaymentId),
    );
  /** What the submit button does: the view words it. */
  const ctaKind: "submitting" | "place" | "continue" = submitting
    ? "submitting"
    : covered
      ? "place"
      : selectedPayment &&
          (selectedPayment.requiresRedirect ||
            isStripePaymentMethod(selectedPayment))
        ? "continue"
        : "place";

  const isEmpty =
    hydrated && !resumingPayment && visibleLines.length === 0 && !submitting && !payingInline;
  const nothingOrderable =
    hydrated && visibleLines.length > 0 && orderableLines.length === 0;
  const hasUnavailable = visibleLines.some((line) => line.isSellable === false);
  const showLayout =
    hydrated &&
    summaryLines.length > 0 &&
    !hasUnavailable &&
    (orderableLines.length > 0 || payingInline || submitting);

  const bindShipping = (field: keyof AddressFields) => ({
    value: shipping[field] ?? "",
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      // Also when the browser filled it without the cursor in it.
      const key: TouchedField = `shipping.${field}`;
      setTouched((prev) => (prev.has(key) ? prev : new Set(prev).add(key)));
      const value = field === "postalCode" ? latinDigits(e.target.value) : e.target.value;
      if (field === "address2") deliveryParts.keepLines();
      setShipping((prev) => ({ ...prev, [field]: value }));
    },
  });
  const bindBilling = (field: keyof AddressFields) => ({
    value: billing[field] ?? "",
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      if (field === "address2") billToParts.keepLines();
      setBilling((prev) => ({
        ...prev,
        [field]: field === "postalCode" ? latinDigits(e.target.value) : e.target.value,
      }));
    },
  });

  const copy = useShopCopy();
  const hasOwnText = useShopHasOwnText();
  /** The names of those fields as the shopper reads them, for the summary (absent: the message names its field). */
  const [fieldLabels, setFieldLabels] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement | null>(null);
  // A field the shopper has fixed loses its message, and one still wrong says what is wrong now
  // (dropdowns change their value without an input event, so this runs after any change of the
  // form's values).
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    setFieldErrors((current) => {
      const names = Object.keys(current);
      if (names.length === 0) return current;
      const kept = formFieldProblems(form)
        .filter((problem) => problem.name in current)
        .map((problem) => [problem.name, problemText(form, problem, copy, hasOwnText).text] as const);
      const same = kept.length === names.length && kept.every(([name, text]) => current[name] === text);
      return same ? current : Object.fromEntries(kept);
    });
  }, [email, shipping, shippingParts, billing, billingParts, billingSame, answers, copy, hasOwnText]);

  /**
   * The form is `noValidate`: the browser's checks still decide what is missing, but the page says
   * it in its own words under each field and in a summary, and moves to the first one (UAE-G883).
   * True when nothing is missing.
   */
  function checkFormFields(form: HTMLFormElement): boolean {
    formRef.current = form;
    const problems = formFieldProblems(form);
    if (problems.length > 0) {
      const said = problems.map((problem) => ({ name: problem.name, ...problemText(form, problem, copy, hasOwnText) }));
      setFieldErrors(Object.fromEntries(said.map(({ name, text }) => [name, text])));
      setFieldLabels(
        Object.fromEntries(said.filter((one) => !one.namesField).map(({ name }) => [name, fieldLabel(form, name)])),
      );
      fieldControl(form, problems[0]!.name)?.focus();
      return false;
    }
    setFieldErrors({});
    return true;
  }

  const activeSaved = addressChoices.find((address) => address.id === activeAddressId) ?? null;
  // By the saved record, not the form: the fields stay open while they are being corrected.
  const addressToCorrect = activeSaved && incomplete(activeSaved) ? activeSaved.id : null;
  /** The chosen address as it is shown: its summary, or null while its fields are open. */
  const summarised = addressToCorrect ? null : activeSaved;
  // Opened to be corrected: what is missing is said at once, not only at Pay. Again when the
  // country's regions arrive, which can add one.
  useEffect(() => {
    if (!addressToCorrect) return;
    // Once the fields are drawn: they say themselves what they lack.
    const frame = window.requestAnimationFrame(() => {
      const form = document.getElementById(CHECKOUT_FORM_ID);
      if (!(form instanceof HTMLFormElement)) return;
      formRef.current = form;
      const said = deliveryFieldMessages(form, copy, hasOwnText);
      setFieldErrors(Object.fromEntries(said.map(({ name, text }) => [name, text])));
      setFieldLabels(Object.fromEntries(said.filter((one) => !one.namesField).map(({ name }) => [name, fieldLabel(form, name)])));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [addressToCorrect, regionSet, copy, hasOwnText]);

  /** The delivery fields to send: nothing the page does not show the shopper. */
  function shippingToSend(): AddressFields {
    return {
      ...shipping,
      company: fieldRules.company === "HIDDEN" ? "" : shipping.company,
      address2: fieldRules.address2 === "HIDDEN" && !summarised ? "" : shipping.address2,
    };
  }

  /**
   * The chosen saved address for its summary: the very fields that are sent, never the saved record
   * beside them (point 782). Null for a new address and for one to correct: the page has their fields.
   */
  const activeSavedAddress = summarised ? shippingToSend() : null;

  function submitValues() {
    return {
      email,
      shipping: shippingToSend(),
      shippingParts,
      billingSameAsShipping: billingSame,
      // Billing has no phone field of its own — reuse the delivery contact.
      billing: billingSame ? undefined : { ...billing, phone: shipping.phone },
      billingParts,
      answers,
      marketing,
    };
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!checkFormFields(event.currentTarget)) return;
    void checkout.submitCheckout(submitValues());
  }

  /**
   * Places the order for a payment the shopper already confirmed in Apple Pay / Google Pay
   * (Stripe): the same field checks and order placement as the Pay button, without the card form's
   * checks (the wallet brings its card). Resolves with the order to pay, or null when none was
   * placed (the checkout shows why).
   */
  /** For Apple Pay / Google Pay: whether every field is filled (silent), and the Pay button's checks. */
  const walletFieldsCheck = {
    isComplete: (): boolean => {
      const form = formRef.current ?? document.getElementById(CHECKOUT_FORM_ID);
      return form instanceof HTMLFormElement && formFieldProblems(form).length === 0;
    },
    check: (): boolean => {
      const form = formRef.current ?? document.getElementById(CHECKOUT_FORM_ID);
      return form instanceof HTMLFormElement && checkFormFields(form);
    },
  };

  async function placeOrderForWallet(): Promise<string | null> {
    const form = formRef.current ?? document.getElementById(CHECKOUT_FORM_ID);
    if (!(form instanceof HTMLFormElement) || !checkFormFields(form)) return null;
    return checkout.submitCheckout(submitValues(), { walletConfirmed: true });
  }

  function addFromCheckout(product: CatalogProduct) {
    if (!canAddToOrder(product)) return;
    // Instant in the summary; the checkout session rebuilds itself once the
    // bag changes and the background sync lands.
    addItemOptimistic({
      sku: product.sku,
      variantId: product.variantId,
      quantity: 1,
      railSource: railSourceOf(product),
      line: {
        slug: product.slug,
        title: product.title,
        imageUrl: product.imageUrl ?? undefined,
        unitPrice: product.price ?? 0,
        currency: product.currency,
      },
    });
  }


  function fillTestData() {
    if (!testData) return;
    setEmail(testData.email);
    resetShippingParts();
    setShipping({ ...testData.shipping });
    setBillingSame(true);
  }

  return {
    hydrated,
    checkout,
    /** Places the order for Apple Pay / Google Pay (Stripe) confirmed before it existed. */
    placeOrderForWallet,
    walletFieldsCheck,
    /** Fields to fix, by form name (shown under each field and in the summary). */
    fieldErrors,
    fieldLabels,
    session,
    countryCode,
    /** The countries a multi-country market delivers to (null: a one-country market, no field). */
    destinations,
    /** Choose the country the order goes to (multi-country markets). */
    chooseDestination,
    /** Which fields this checkout asks for (admin: Settings → Checkout). */
    fieldRules,
    /** The email must be given: the market asks for it, or the chosen payment method needs it. */
    emailRequired,
    /** Required fields the chosen saved address does not hold: asked for under it. */
    savedAddressLacks: missingFromSavedAddress(
      fieldRules,
      // The saved record, not the form: a field being typed in must stay.
      summarised ? savedAccountAddressFields(summarised, regionSet) : null,
    ),
    marketingBoxes,
    marketing,
    setMarketingChoice,
    regionSet,
    testData,
    fillTestData,
    email,
    setEmail,
    /** The checkout form's onBlur: keeps a guest's contact before the order is placed. */
    onFieldLeft,
    shipping,
    setShipping,
    billing,
    setBilling,
    billingSame,
    setBillingSame,
    questions,
    answers,
    setAnswer,
    summaryOpen,
    setSummaryOpen,
    savedAddresses,
    /** Saved addresses for this checkout's country, the one in the form, and how to pick (D146). */
    addressChoices,
    activeAddressId,
    /** The chosen saved address as delivery fields, for its summary; null for a new address. */
    activeSavedAddress,
    /** The chosen saved address whose fields are open because it is not complete (its id). */
    addressToCorrect,
    chooseSavedAddress,
    visibleLines,
    orderableLines,
    summaryLines,
    leftOutCount,
    /** The order total is being brought up to date after a bag change (summary busy, Pay waits). */
    updating: checkout.updating,
    missThis,
    missThisSections,
    missThisLoading,
    canAddToOrder,
    addFromCheckout,
    currency,
    subtotal,
    shippingFee,
    deliveryUnavailable,
    discount,
    tax,
    total,
    promoSnapshot,
    shipDiscount,
    giftCards,
    storeCredit: storeCreditAppliedFrom(promoSnapshot),
    amountPayable,
    payableRounding,
    warnings,
    earnPreview,
    selectedPayment,
    submitting,
    covered,
    payLang,
    tabbyPrescore,
    tabbyRejected,
    tamaraPrecheck,
    tamaraRejected,
    staffPaymentBlocked,
    canSubmit,
    /** Why Pay waits on the card form (shown under Pay): loading, failed, or null. */
    payWait: cardFormWaits ? (payState.cardForm === "failed" ? ("failed" as const) : ("loading" as const)) : null,
    ctaKind,
    isEmpty,
    nothingOrderable,
    hasUnavailable,
    showLayout,
    payingInline,
    bindShipping,
    bindBilling,
    shippingParts,
    setShippingPart: (key: AddressPartKey, value: string) => {
      // The parts make the lines from now on: an emptied flat must not leave the old second line.
      if (deliveryParts.fromLines) setShipping((prev) => ({ ...prev, address2: "" }));
      deliveryParts.setPart(key, value);
    },
    /** The shopper types in the delivery address's two classic lines. */
    typeShippingLine: (address1: string) => {
      deliveryParts.keepLines();
      setShipping((prev) => ({ ...prev, address1 }));
    },
    billingParts,
    setBillingPart: (key: AddressPartKey, value: string) => {
      if (billToParts.fromLines) setBilling((prev) => ({ ...prev, address2: "" }));
      billToParts.setPart(key, value);
    },
    typeBillingLine: (address1: string) => {
      billToParts.keepLines();
      setBilling((prev) => ({ ...prev, address1 }));
    },
    applyPlaceToShipping: (parsed: ParsedStreetAddress) => {
      deliveryParts.keepLines();
      applyGooglePlace(setShipping, parsed, regionSet);
    },
    applyPlaceToBilling: (parsed: ParsedStreetAddress) => {
      billToParts.keepLines();
      applyGooglePlace(setBilling, parsed, regionSet);
    },
    handleSubmit,
  };
}
