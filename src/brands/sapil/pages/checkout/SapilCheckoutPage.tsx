"use client";

import { isBankTransferMethod } from "@/features/orders/utils/bankTransfer";
import { distinctSize } from "@/features/cart/utils/distinctSize";
import { SAPIL_PAYMENT_LOADING } from "@/brands/sapil/components/checkout/sapilPaymentLoading";
import { PaymentFormLoading, PaymentOptionsLoading } from "@/features/checkout/components/PaymentFormLoading";
import { goodsCodes, listedDeliveryOfferSaving, listedOfferSaving } from "@/features/promotions/utils/appliedOffers";
import { SavedAddressPicker } from "@/features/checkout/components/SavedAddressPicker";
import { SavedAddressSummary } from "@/features/checkout/components/SavedAddressSummary";
import { optionsNotKnownYet } from "@/features/checkout/utils/optionsNotKnownYet";
import { addressNeedsCity, STREET_MIN_LENGTH } from "@/features/checkout/utils/savedAddressComplete";
import { SapilNoOptions } from "../../components/checkout/SapilNoOptions";
import { moneySummaryRows, offersCoverDiscount, payableDiffers } from "@/features/promotions/utils/moneySummaryRows";
import { toSapilSummaryRows } from "../../components/checkout/summaryRows";
import { SapilLineOfferTags, useSapilSavings } from "../../components/bag/SapilOfferTags";
import { SapilGiftRow } from "../../components/bag/SapilGiftRow";
import { toBagGiftData } from "../../components/bag/bagData";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { OrderChangedModal } from "@/features/checkout/components/OrderChangedModal";
import { Select } from "@/components/ui/select/Select";
import { countryLabel } from "@/features/account/utils/addressDisplay";
import { taxSummary } from "@/features/cart/utils/taxSummary";
import { useFailureToast } from "@/components/ui/Toaster";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { SapilPromoProgress } from "../../components/bag/SapilPromoProgress";
import { SapilAppliedOffers } from "../../components/bag/SapilAppliedOffers";
import { useBag } from "@/features/cart/hooks/useBag";
import { useMarketDelivery } from "@/features/markets/hooks/useMarketDelivery";
import { SapilInlinePayment, SapilTabbyCard, SapilTamaraCard } from "../../components/checkout/SapilInlinePayment";
import { SapilPointsBox } from "../../components/checkout/SapilPointsBox";
import { applyGooglePlace, useCheckoutForm } from "@/features/checkout/hooks/useCheckoutForm";
import { usePaymentOptions } from "@/features/checkout/hooks/usePaymentOptions";
import { usePaymentFormWait } from "@/features/checkout/hooks/usePaymentFormWait";
import type { CheckoutAnswers, CheckoutQuestion } from "@/features/checkout/types/checkout";
import type { CheckoutFieldRules } from "@/features/checkout/utils/checkoutFields";
import { isAnswerMissing } from "@/features/checkout/utils/checkoutQuestions";
import { deliveryOptionTitles, paymentStepKinds } from "@/features/checkout/utils/methodLabels";
import type { PayRow } from "@/features/checkout/utils/paymentOptions";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";
import { useCouponForm } from "@/features/promotions/hooks/useCouponForm";
import { useGiftAwards } from "@/features/promotions/hooks/useGiftAwards";
import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { GooglePlacesProvider } from "@/lib/google/GooglePlacesProvider";
import { loyaltyLineFromQuote } from "@/features/loyalty/hooks/useLoyaltyRedemption";
import { readLoyaltyRedemption } from "@/features/loyalty/types/loyalty";
import { useCartStore } from "@/stores/useCartStore";
import { Button, Wrap, type RadioCardOption } from "../../ui";
import { buttonClass } from "../../ui/Button";
import { cx } from "../../ui/shared";
import { useSapilCopy, type SapilTranslator } from "../../i18n/SapilCopy";
import { linePriceParts, lineHref } from "../../components/bag/bagData";
import { SapilPromoCodes } from "../../components/checkout/SapilPromoCodes";
import {
  CheckoutEmptyCard,
  OrderSummary,
  SummaryToggle,
  type AddressErrors,
  type SummaryLine,
  type SummaryTotalRow,
} from "../../components/checkout/CheckoutParts";
import {
  BillingSection,
  CheckoutCta,
  CheckoutTop,
  DeliverySection,
  PaymentSection,
  QuestionsSection,
  ShippingMethodSection,
  questionFieldId,
  etaText,
  feeText,
  isCashMethod,
  paymentKindsText,
  type CheckoutAddress,
} from "../../components/checkout/CheckoutSections";
import { EarnNote, GiftCardBox, MissThisRow, StoreCreditBox } from "../../components/checkout/CheckoutExtras";
import { exampleForNumber, isValidMobile } from "../../components/commerce/SapilPhoneField";
import {
  DEFAULT_TILE,
  SapilLink,
  SapilSkeleton,
  richText,
  useSapilMoney,
  useSapilMoneyParts,
} from "../../components/commerce/shared";
import { useLastKnown } from "@/components/ui/BusyContent";
import { CodBlockNote } from "@/features/checkout/components/checkout/CodBlockNote";
import { OrderLimitNote } from "@/features/checkout/components/checkout/OrderLimitNote";
import { leavesOnText } from "@/lib/format/closedDays";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { BagLineNotices } from "@/features/cart/components/BagLineNotices";
import { SAPIL_CHECKOUT_NOTICES } from "../../components/bag/bagNotices";
import { PickupPointPicker, type PickupPointStyles } from "@/features/checkout/components/pickup/PickupPointPicker";
import { CHECKOUT_FORM_ID, WalletFieldsCheckProvider, WalletOrderPlacementProvider } from "@/features/checkout/context/WalletOrderPlacement";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Client checks before the API sees the address (inline message under each field). */
function validateAddress(
  email: string,
  address: CheckoutAddress,
  t: SapilTranslator,
  /** What the region is called; null when the country has no region list (the region is then optional). */
  regionKey: "emirate" | "region" | null,
  marketCountry: string,
  /** What the market asks for, for the delivery address; left out for billing. */
  delivery?: { rules: CheckoutFieldRules; emailRequired: boolean; cityNeeded: boolean },
): AddressErrors {
  const errors: AddressErrors = {};
  const withContact = Boolean(delivery);
  if (delivery && (delivery.emailRequired || email.trim()) && !EMAIL.test(email.trim())) errors.email = t("checkout.emailError");
  if (delivery?.rules.company === "REQUIRED" && !address.company?.trim()) errors.company = t("checkout.companyError");
  if (delivery?.rules.address2 === "REQUIRED" && !address.address2?.trim()) errors.address2 = t("checkout.apartmentError");
  if (delivery?.rules.postalCode === "REQUIRED" && !address.postalCode?.trim()) errors.postalCode = t("checkout.postalCodeError");
  if (!address.fullName.trim()) errors.fullName = t("checkout.fullNameError");
  if (withContact && !isValidMobile(address.phone)) {
    // An example only for a known country (the typed number's, else the market's).
    const example = exampleForNumber(address.phone, marketCountry);
    errors.phone = example ? t("checkout.phoneError", { example }) : t("checkout.phoneErrorPlain");
  }
  if (address.address1.trim().length < STREET_MIN_LENGTH) errors.address1 = t("checkout.streetError");
  if ((delivery?.cityNeeded ?? true) && !address.city.trim()) errors.city = t("checkout.cityError");
  if (regionKey && !address.emirate) {
    errors.emirate = regionKey === "emirate" ? t("checkout.emirateError") : t("checkout.regionError");
  }
  return errors;
}

type QuestionErrors = Record<string, string | undefined>;

const pickupStyles: PickupPointStyles = {
  root: "mt-[14px] flex flex-col gap-[12px] rounded-[20px] border border-sapil-line p-[18px] outline-none",
  title: "text-[15px] font-[500] text-sapil-ink",
  text: "text-[13px] leading-[1.5] text-sapil-ink-2",
  error: "text-[13px] leading-[1.5] text-sapil-sale",
  input: "min-h-[48px] rounded-[14px] border border-sapil-line bg-sapil-white px-[16px] text-[16px] text-sapil-ink",
  button:
    "min-h-[48px] rounded-[14px] border border-sapil-line bg-sapil-white px-[16px] text-[14px] text-sapil-ink hover:border-sapil-ink disabled:opacity-55",
  link: "min-h-[44px] self-start text-[14px] font-[500] text-sapil-ink underline underline-offset-4 disabled:opacity-55",
  option:
    "rounded-[14px] border border-sapil-line bg-sapil-white px-[16px] py-[12px] hover:border-sapil-ink disabled:cursor-not-allowed disabled:opacity-55",
  optionActive: "!border-sapil-ink",
  name: "text-[14px] font-[500] text-sapil-ink",
  tag: "shrink-0 text-[13px] text-sapil-ink-2",
  map: "h-[260px] w-full overflow-hidden rounded-[14px] border border-sapil-line",
  pinColor: "var(--sapil-accent)",
  activePinColor: "var(--sapil-accent-2)",
};

/** Client check of the market's checkout questions (inline message under each one that needs an answer). */
function validateQuestions(questions: readonly CheckoutQuestion[], answers: CheckoutAnswers, t: SapilTranslator): QuestionErrors {
  const errors: QuestionErrors = {};
  for (const question of questions) {
    if (!isAnswerMissing(question, answers[question.key])) continue;
    errors[question.key] = question.type === "CHECKBOX" ? t("checkout.questionTickError") : t("checkout.questionRequiredError");
  }
  return errors;
}

/** Form order: the first field with an error gets focus. */
const SHIP_FIELDS: Array<[keyof AddressErrors, string]> = [
  ["email", "co-email"],
  ["fullName", "ship-name"],
  ["company", "ship-company"],
  ["phone", "co-phone"],
  ["address1", "ship-street"],
  ["address2", "ship-apt"],
  ["city", "ship-area"],
  ["emirate", "ship-region"],
  ["postalCode", "ship-postal"],
];
const BILL_FIELDS: Array<[keyof AddressErrors, string]> = [
  ["fullName", "bill-name"],
  ["address1", "bill-street"],
  ["city", "bill-area"],
  ["emirate", "bill-region"],
];

function focusField(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

/**
 * Sapil checkout in Swiss Arabian's layout (`CheckoutPageView`): one page with
 * Delivery, Shipping method, Billing information and Payment, then Place
 * order; the order summary beside it (a toggle above the form on phones).
 * Sapil styling and copy; every rule lives in the shared checkout hooks.
 */
export function SapilCheckoutPage() {
  const t = useSapilCopy();
  // Wording both brands share (closed days).
  const shared = useShopCopy();
  const locale = useShopLocale();
  const money = useSapilMoney();
  const moneyParts = useSapilMoneyParts();
  const f = useCheckoutForm();
  const bag = useBag();
  // The last known amount stays (with a sweep) while the order is re-priced (QA-72).
  const payableKnown = useLastKnown(f.amountPayable ?? f.total);
  const coupon = useCouponForm();
  const marketDelivery = useMarketDelivery();
  // The market's published policies (UAE-G457); one it does not publish is named, not linked.
  const policies = usePolicyLinks();
  const cartLoyalty = useCartStore((s) => s.loyaltyRedemption);
  // Every item is held: the bag is not empty, but there is nothing to order.
  const noneOrderable = useCartStore((s) => s.lines.length === 0 && s.unavailableLines.length > 0);
  const { checkout, session, currency } = f;
  // U115: a failed action is also a toast (the line on the page stays).
  // "Your order has changed" is a decision (the dialog below), never only a toast (owner 2026-12-12).
  useFailureToast(checkout.orderChanges ? null : checkout.errorMsg, { inline: true });
  const router = useLocaleRouter();
  const gifts = useGiftAwards(f.promoSnapshot, currency);
  const savings = useSapilSavings(f.promoSnapshot, currency, money);

  const [errors, setErrors] = useState<AddressErrors>({});
  const [billingErrors, setBillingErrors] = useState<AddressErrors>({});
  const [questionErrors, setQuestionErrors] = useState<QuestionErrors>({});

  // What the country's first-level regions are called (its region set), not a fixed country.
  const regionKey = f.regionSet?.kind === "EMIRATE" ? "emirate" : "region";
  const region = {
    regionLabel: regionKey === "emirate" ? t("checkout.emirate") : t("checkout.region"),
    regionPlaceholder: regionKey === "emirate" ? t("checkout.emiratePlaceholder") : t("checkout.regionPlaceholder"),
    regions: f.regionSet?.regions ?? [],
    countryCode: f.countryCode,
  };

  const payKinds = useMemo(() => paymentStepKinds(checkout.paymentMethods), [checkout.paymentMethods]);
  const payment = usePaymentOptions({
    methods: checkout.paymentMethods,
    selectedId: checkout.selectedPaymentId,
    submitting: f.submitting,
    amountPayable: f.amountPayable,
    inlinePayment: checkout.inlinePayment,
    onSelect: (id) => checkout.choosePayment(id),
    onPayNow: () => {
      const form = document.getElementById("checkout-form");
      if (form instanceof HTMLFormElement) form.requestSubmit();
    },
    tabbyPrescore: f.tabbyPrescore,
    tabbyLang: f.payLang,
    tamaraPrecheck: f.tamaraPrecheck,
  });
  // The chosen option's form, timed while it has not come: never "Loading…" for good (same rule as
  // Swiss Arabian, usePaymentFormWait; Sapil had no limit before 2026-12-19).
  const [formWaitRound, setFormWaitRound] = useState(0);
  const payActive = payment.activeRow;
  const formOverLimit = usePaymentFormWait(
    payActive?.surface && !(payment.formReady(payActive) && checkout.inlinePayment)
      ? `${payActive.key}|${formWaitRound}`
      : null,
  );
  // Tamara widget key: the method's own (backend metadata), else the address's promo key.
  const tamaraSiteKey = useSiteIntegrations().paymentPromos.tamara?.publicKey ?? "";

  /** Delivery, the checkout questions and (when separate) billing; focuses the first field to fix. */
  const deliveryRules = { rules: f.fieldRules, emailRequired: f.emailRequired, cityNeeded: addressNeedsCity(f.regionSet) };
  // A saved address opened to be corrected says at once what is missing (point 785); again when the
  // country's regions arrive, which can add one.
  const correcting = f.addressToCorrect ? `${f.addressToCorrect}:${f.regionSet?.countryCode ?? ""}` : null;
  const [correctingShown, setCorrectingShown] = useState<string | null>(null);
  if (correcting !== correctingShown) {
    setCorrectingShown(correcting);
    if (correcting) {
      const found = validateAddress(f.email, f.shipping, t, f.regionSet ? regionKey : null, f.countryCode, deliveryRules);
      setErrors((prev) => ({ ...found, email: prev.email }));
    }
  }
  function chooseSavedAddress(id: string) {
    // What was wrong belonged to the address before.
    setErrors((prev) => ({ email: prev.email }));
    f.chooseSavedAddress(id);
  }
  function checkFields(): boolean {
    const requiredRegion = f.regionSet ? regionKey : null;
    const shipFound = validateAddress(f.email, f.shipping, t, requiredRegion, f.countryCode, deliveryRules);
    const billFound = f.billingSame
      ? {}
      : validateAddress(f.email, { ...f.billing, phone: f.shipping.phone }, t, requiredRegion, f.countryCode);
    setErrors(shipFound);
    setBillingErrors(billFound);
    const questionsFound = validateQuestions(f.questions, f.answers, t);
    setQuestionErrors(questionsFound);
    const firstQuestion = f.questions.find((question) => questionsFound[question.key]);
    // Page order: delivery, questions, then billing.
    const first =
      SHIP_FIELDS.find(([key]) => shipFound[key])?.[1] ??
      (firstQuestion ? questionFieldId(firstQuestion.key) : undefined) ??
      BILL_FIELDS.find(([key]) => billFound[key])?.[1];
    if (first) {
      window.requestAnimationFrame(() => focusField(first));
      return false;
    }
    return true;
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (!checkFields()) {
      event.preventDefault();
      return;
    }
    f.handleSubmit(event);
  }

  /** Apple Pay / Google Pay (Stripe) confirmed before the order exists: this page's checks, then the order. */
  /** For Apple Pay / Google Pay: Sapil's own checks and the shared ones, silent or marking. */
  const walletFieldsCheck = {
    isComplete: (): boolean => {
      const requiredRegion = f.regionSet ? regionKey : null;
      const ship = validateAddress(f.email, f.shipping, t, requiredRegion, f.countryCode, deliveryRules);
      const bill = f.billingSame
        ? {}
        : validateAddress(f.email, { ...f.billing, phone: f.shipping.phone }, t, requiredRegion, f.countryCode);
      const questions = validateQuestions(f.questions, f.answers, t);
      const none = (found: object) => Object.values(found).every((value) => !value);
      return none(ship) && none(bill) && none(questions) && f.walletFieldsCheck.isComplete();
    },
    check: (): boolean => checkFields() && f.walletFieldsCheck.check(),
  };

  async function placeOrderForWallet(): Promise<string | null> {
    if (!checkFields()) return null;
    return f.placeOrderForWallet();
  }

  const setShippingField = (field: keyof CheckoutAddress, value: string) => {
    f.setShipping((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof AddressErrors]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };
  const setAnswer = (key: string, value: string) => {
    f.setAnswer(key, value);
    if (questionErrors[key]) setQuestionErrors((prev) => ({ ...prev, [key]: undefined }));
  };
  const setBillingField = (field: keyof CheckoutAddress, value: string) => {
    f.setBilling((prev) => ({ ...prev, [field]: value }));
    if (billingErrors[field as keyof AddressErrors]) setBillingErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  /* ——— states before the form ——— */
  if (!f.hydrated) {
    return (
      <Wrap className="w-full !max-w-[calc(1200px+2*var(--sapil-gut))] pt-[40px] pb-[48px] min-h-[70vh]" aria-busy="true">
        <p className="sr-only" role="status">
          {t("checkout.loading")}
        </p>
        <SapilSkeleton className="h-[18px] w-[180px] mb-[18px]" />
        <SapilSkeleton className="h-[52px] w-[260px] mb-[28px]" />
        <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(280px,420px)] gap-[48px] max-900:grid-cols-[minmax(0,1fr)]">
          <SapilSkeleton className="h-[480px] !rounded-[8px] max-900:h-[320px]" />
          <SapilSkeleton className="h-[420px] !rounded-[8px] max-900:hidden" />
        </div>
      </Wrap>
    );
  }

  if (f.isEmpty || f.hasUnavailable || f.nothingOrderable) {
    const [title, body, cta, href] = f.isEmpty && noneOrderable
      ? [shared("checkout.orderChanged.nothingOrderable"), "", t("checkout.emptyCta"), "/products"]
      : f.isEmpty
      ? [t("checkout.emptyTitle"), t("checkout.emptyBody"), t("checkout.emptyCta"), "/products"]
      : f.hasUnavailable
        ? [t("checkout.unavailableTitle"), t("checkout.unavailableBody"), t("checkout.backToBag"), "/cart"]
        : [t("checkout.notOrderableTitle"), t("checkout.notOrderableBody"), t("checkout.backToBag"), "/cart"];
    return (
      <>
        <CheckoutTop />
        <div className="w-full max-w-[calc(1200px+2*var(--sapil-gut))] mx-auto px-sapil-gut">
          <BagLineNotices look={SAPIL_CHECKOUT_NOTICES} className="mb-[20px]" />
        </div>
        <Wrap className="w-full pb-[48px] max-900:pb-[56px] min-h-[50vh]">
          <CheckoutEmptyCard title={title} body={body} actions={<Button href={href} LinkComponent={SapilLink}>{cta}</Button>} />
        </Wrap>
      </>
    );
  }

  if (!f.showLayout) return <></>;

  /* ——— summary data ——— */
  const summaryLines: SummaryLine[] = f.summaryLines.map((line) => {
    const prices = linePriceParts(line, f.promoSnapshot, bag.promotions);
    return {
      key: line.cartItemId ?? line.variantId,
      name: line.title,
      href: lineHref(line),
      imageSrc: line.imageUrl,
      tile: DEFAULT_TILE,
      quantity: line.quantity,
      max: line.maxQuantity,
      meta: distinctSize(line.title, line.sizeLabel) ?? undefined,
      offers: <SapilLineOfferTags snapshot={f.promoSnapshot} line={line} currency={line.currency ?? currency} />,
      price: money(prices.sale ?? prices.list, line.currency),
      was: prices.sale != null ? money(prices.list, line.currency) : undefined,
    };
  });
  // Gifts as summary lines, the same row as the bag and drawer (owner, 2026-12-11). A gift still to
  // choose is asked for here too, in the bag's own row: a silent checkout let a shopper pay without
  // choosing it (2026-12-20, both brands ask at checkout).
  const giftData = toBagGiftData(gifts.views, money);
  const giftLines: ReactNode[] = giftData.map((gift) => <SapilGiftRow key={gift.key} gift={gift} size="summary" />);
  // On phones the summary folds behind its toggle: a gift still to choose is asked for under the toggle
  // too, so it is never hidden (2026-12-20, both brands).
  const giftToChoose = giftData.find((gift) => gift.kind === "choose");

  // The checkout session's own quote wins over the cart's stored one.
  const sessionPointsQuote = readLoyaltyRedemption(f.promoSnapshot, session?.promotionSnapshot, session?.promotions);
  const points = loyaltyLineFromQuote(sessionPointsQuote ?? cartLoyalty);
  const taxDisplay = session?.context?.taxDisplay;
  // The money rows: the one rule for both brands' bag, checkout and orders (UAE-G1079), in
  // Sapil's words. Amounts only from the checkout session's quote; none until it arrives (UAE-G461).
  const rows: SummaryTotalRow[] =
    f.subtotal == null || f.total == null
      ? []
      : toSapilSummaryRows(
          moneySummaryRows({
            subtotal: f.subtotal,
            discount: f.discount,
            couponCode: goodsCodes(f.promoSnapshot),
            // The offer rows above the totals already say what they take off.
            offersListed: offersCoverDiscount(listedOfferSaving(f.promoSnapshot), f.discount),
            deliveryOffersListed: offersCoverDiscount(listedDeliveryOfferSaving(f.promoSnapshot), f.shipDiscount),
            // Delivery once the session has priced it (a chosen method), else no row.
            shipping: f.shippingFee ?? undefined,
            shippingUnavailable: f.deliveryUnavailable,
            shippingDiscount: f.shipDiscount,
            tax: taxDisplay ? { amount: f.tax, pricesIncludeTax: taxDisplay.pricesIncludeTax === true, taxLabel: taxDisplay.taxLabel, taxLabels: taxDisplay.taxLabels } : null,
            total: f.total,
            loyalty: points ? { points: points.points, amount: points.amount, currency: points.currency } : null,
            giftCards: f.giftCards.map((card, index) => ({
              key: card.usageId ?? card.maskedCode ?? String(index),
              maskedCode: card.maskedCode ?? null,
              amount: Number(card.amount),
              currency: card.currencyCode ?? null,
            })),
            storeCredit: f.storeCredit,
            payableRounding: f.payableRounding,
            amountPayable: f.amountPayable,
            totalSavings: savings?.amount ?? 0,
          }),
          { surface: "checkout", t, money, currency, locale, savingsLabel: savings?.label },
        ).rows;
  const tax = taxSummary(session?.context?.taxDisplay, f.tax, locale, t("account.odTax"));
  const payable = payableKnown.value;
  const showPayable = payableDiffers(f.total, f.amountPayable);
  const grandParts =
    payable == null
      ? { currency: "", amount: "", busy: true }
      : { ...moneyParts(payable, currency), busy: payableKnown.stale || f.updating };
  // No "Secure checkout" line in the summary (owner, 2026-12-11); the free-delivery rule stays.
  const trust: string[] = [];
  // The standard method's own line, named (UAE-G449): never the lowest threshold of all methods.
  const freeOver = marketDelivery.standardFreeOver;
  if (freeOver) {
    trust.push(
      t("checkout.trustFreeFromMethod", {
        amount: money(freeOver.threshold, marketDelivery.currency),
        method: freeOver.methodName,
      }),
    );
  }

  /* ——— shipping + payment data ——— */
  const deliveryTitles = deliveryOptionTitles(checkout.deliveryMethods);
  const chosenDelivery = checkout.deliveryMethods.find((method) => method.zoneDeliveryMethodId === checkout.selectedDeliveryId);
  const deliveryOptions: RadioCardOption[] = checkout.deliveryMethods.map((method) => ({
    value: method.zoneDeliveryMethodId,
    title: deliveryTitles.get(method.zoneDeliveryMethodId) ?? method.displayName,
    description:
      [etaText(method, t, locale), leavesOnText(method.metadata?.leavesOn, shared, locale)].filter(Boolean).join(" · ") || undefined,
    fee: feeText(method, currency, money, t),
    disabled: f.submitting,
  }));

  // Only what this market offers (the groups list nothing else).
  const payGroups = payment.groups.filter((group) => group.rows.length > 0);
  const payableText = payable == null ? t("bag.updating") : money(payable, currency);

  function panelFor(row: PayRow): ReactNode {
    if (row.surface) {
      return payment.formReady(row) && checkout.inlinePayment ? (
        <SapilInlinePayment
          session={checkout.inlinePayment}
          surface={row.surface}
          email={f.email}
          name={f.shipping.fullName}
          phone={f.shipping.phone}
          country={f.countryCode}
          payLabel={t("checkout.payAmount", { amount: payableText })}
        />
      ) : (checkout.inlineFormFailed && !checkout.inlinePayment) || formOverLimit ? (
        <div className="flex flex-col items-start gap-2" role="alert">
          <p className="text-[14px] text-sapil-ink-2">
            {t(checkout.inlineFormIssue?.kind === "unavailable" ? "checkout.cardUnavailable" : "checkout.cardFormFailed")}
          </p>
          <button
            type="button"
            className="text-[14px] underline underline-offset-4"
            // Ask for the form again, and send the choice again: the wait can be for the server to
            // take the chosen method (QA-55, as on Swiss Arabian).
            onClick={() => {
              setFormWaitRound((value) => value + 1);
              checkout.retryInlineForm();
              if (row.zoneId) void checkout.choosePayment(row.zoneId);
            }}
          >
            {t("checkout.tryAgain")}
          </button>
        </div>
      ) : (
        // C120: the spinner and the shape of what is coming (card fields, or the wallet's button).
        <PaymentFormLoading
          palette={SAPIL_PAYMENT_LOADING}
          kind={row.surface}
          buttonHeight={50}
          label={
            row.surface === "card"
              ? t("checkout.cardFormLoading")
              : t("checkout.walletLoading", { wallet: row.surface === "apple_pay" ? "Apple Pay" : "Google Pay" })
          }
        />
      );
    }
    // The instalment cards quote the amount in its currency: without a known one they stay hidden.
    if (row.tabby !== undefined && !row.disabled && currency && payable != null && payable > 0) {
      return <SapilTabbyCard config={row.tabby || null} total={payable} currency={currency} lang={f.payLang} />;
    }
    if (row.tamara !== undefined && !row.disabled && currency && payable != null && payable > 0) {
      return <SapilTamaraCard publicKey={row.tamara || tamaraSiteKey} total={payable} currency={currency} lang={f.payLang} />;
    }
    return undefined;
  }

  const activeRow = payment.activeRow;
  const submitLabel = f.submitting
    ? t("checkout.placing")
    : f.updating
    ? t("checkout.updatingTotal")
    : payment.covered
      ? t("checkout.placeOrder", { amount: payableText })
      : f.ctaKind === "continue"
        ? t("checkout.continueToPay", { amount: payableText })
        : // Nothing is paid on this page: the courier or the shopper's bank comes later.
          activeRow?.method && (isCashMethod(activeRow.method) || isBankTransferMethod(activeRow.method))
          ? t("checkout.placeOrder", { amount: payableText })
          : t("checkout.payAmount", { amount: payableText });
  const payNowLabel = f.submitting
    ? t("checkout.placing")
    : f.updating
    ? t("checkout.updatingTotal")
    : activeRow?.surface === "apple_pay"
      ? t("checkout.payWithApple")
      : activeRow?.surface === "google_pay"
        ? t("checkout.payWithGoogle")
        : t("checkout.payAmount", { amount: payableText });


  const couponMessage = coupon.signIn
    ? {
        tone: "info" as const,
        content: (
          <>
            {richText(t("checkout.promoSignInToUse"), { code: <b>{coupon.signIn.code}</b> })}{" "}
            <SapilLink href={coupon.signIn.href} className={cx(buttonClass("link"), "!text-[13px]")}>
              {t("checkout.promoSignInLink")}
            </SapilLink>
          </>
        ),
      }
    : coupon.fieldError
      ? { tone: "bad" as const, content: coupon.fieldError }
      : coupon.replacedNote
        ? { tone: "info" as const, content: coupon.replacedNote }
        : null;

  return (
    // Apple Pay / Google Pay (Stripe) inside the payment step ask the checkout for their order.
    <WalletOrderPlacementProvider value={placeOrderForWallet}>
    <WalletFieldsCheckProvider value={walletFieldsCheck}>
      {/* As Swiss Arabian's checkout (owner 2026-12-31): content 1200px wide on a beige page with white
          cards, the order summary 420px on the right, its fields 46px with 10px corners and 12px labels. */}
      <div data-sapil-checkout="" className="bg-sapil-sand flex-1 [--sapil-field-h:46px] [--sapil-field-r:10px] [--sapil-label-size:12px] [--sapil-label-weight:400] [--sapil-label-gap:4px] [--sapil-label-color:var(--sapil-ink-2)]">
      <CheckoutTop />
      <div className="w-full max-w-[calc(1200px+2*var(--sapil-gut))] mx-auto px-sapil-gut grid grid-cols-[minmax(0,1.4fr)_minmax(280px,420px)] gap-[clamp(28px,4vw,48px)] items-start pb-[48px] max-900:flex max-900:flex-col max-900:items-stretch max-900:gap-[8px] max-900:pb-[56px]">
        <SummaryToggle open={f.summaryOpen} onToggle={() => f.setSummaryOpen((open) => !open)} total={payableText} />
        {!f.summaryOpen && giftToChoose ? (
          <div className="hidden max-900:block order-[-1]" data-summary-gift="">
            <SapilGiftRow gift={giftToChoose} size="summary" />
          </div>
        ) : null}
        <div className="min-w-0 max-900:order-3">
          <BagLineNotices look={SAPIL_CHECKOUT_NOTICES} className="mb-[12px]" />
          <GooglePlacesProvider>
            <form id={CHECKOUT_FORM_ID} noValidate onSubmit={onSubmit} onBlur={f.onFieldLeft} className="flex flex-col gap-[8px]">
              <OrderLimitNote session={session} className="m-0 rounded-[14px] bg-sapil-p-peach px-[16px] py-[12px] text-[14px] text-sapil-ink" />
              <MissThisRow products={f.missThis} canAdd={f.canAddToOrder} onAdd={(product) => f.addFromCheckout(product)} />
              {f.missThisSections.map((section) => (
                <MissThisRow
                  key={section.id}
                  title={section.title}
                  products={section.products}
                  canAdd={f.canAddToOrder}
                  onAdd={(product) => f.addFromCheckout(product)}
                />
              ))}
              <DeliverySection
                email={f.email}
                onEmail={(value) => {
                  f.setEmail(value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                address={f.shipping}
                onField={setShippingField}
                onPlace={(parsed) => applyGooglePlace(f.setShipping, parsed, f.regionSet)}
                errors={errors}
                rules={f.fieldRules}
                emailRequired={f.emailRequired}
                cityNeeded={deliveryRules.cityNeeded}
                savedAddressLacks={f.savedAddressLacks}
                marketingBoxes={f.marketingBoxes}
                marketing={f.marketing}
                onMarketing={f.setMarketingChoice}
                addressPicker={
                  f.addressChoices.length ? (
                    <SavedAddressPicker choices={f.addressChoices} value={f.activeAddressId} onChoose={chooseSavedAddress} />
                  ) : null
                }
                savedAddress={
                  f.activeSavedAddress ? (
                    <SavedAddressSummary
                      address={f.activeSavedAddress}
                      countryCode={f.countryCode}
                      className="col-span-full rounded-[16px]"
                    />
                  ) : undefined
                }
                before={
                  <>
                  {f.destinations && f.destinations.length > 0 ? (
                    // A market that delivers to several countries asks where the order goes (UAE-G825).
                    <div className="mb-[16px]">
                      <Select
                        label={t("account.addressesCountry")}
                        placeholder={t("checkout.questionChooseCountry")}
                        name="delCountry"
                        required
                        autoComplete="country"
                        value={f.countryCode}
                        options={f.destinations.map((code) => ({ value: code, label: countryLabel(code, locale) }))}
                        onChange={(code) => f.chooseDestination(code)}
                      />
                    </div>
                  ) : null}
                  {f.testData ? (
                    <p className="flex flex-wrap items-center justify-between gap-x-[12px] gap-y-[6px] mb-[16px] py-[8px] px-[12px] rounded-[12px] border border-dashed border-sapil-line-2 text-[13px] text-sapil-ink-2">
                      <span className="min-w-0 flex-[1_1_12rem]">{t("checkout.testData")}</span>
                      <button type="button" onClick={f.fillTestData} className={cx(buttonClass("link"), "!text-[13px] shrink-0")}>
                        {t("checkout.testDataFill")}
                      </button>
                    </p>
                  ) : null}
                  </>
                }
                {...region}
              />
              <QuestionsSection questions={f.questions} answers={f.answers} onAnswer={setAnswer} errors={questionErrors} />
              <ShippingMethodSection
                options={deliveryOptions}
                value={checkout.selectedDeliveryId}
                onChange={(id) => void checkout.chooseDelivery(id)}
                dispatchMethodCode={chosenDelivery?.methodCode}
                message={optionsNotKnownYet(checkout.status) ? t("checkout.methodLoading") : <SapilNoOptions message={t("checkout.methodNone")} />}
              >
                {chosenDelivery?.needsPickupPoint ? (
                  <PickupPointPicker
                    key={chosenDelivery.zoneDeliveryMethodId}
                    sessionId={checkout.session?.checkoutSessionId ?? null}
                    deliveryMethodId={chosenDelivery.deliveryMethodId}
                    countryCode={checkout.session?.context?.countryCode ?? null}
                    city={f.shipping.city || f.shipping.emirate}
                    chosen={checkout.session?.selectedDeliveryMethod?.pickupPoint ?? null}
                    disabled={f.submitting}
                    onChoose={(pointId) => checkout.chooseDelivery(chosenDelivery.zoneDeliveryMethodId, pointId)}
                    styles={pickupStyles}
                  />
                ) : null}
              </ShippingMethodSection>
              <BillingSection
                same={f.billingSame}
                onSame={f.setBillingSame}
                address={{ ...f.billing, phone: f.shipping.phone }}
                onField={setBillingField}
                onPlace={(parsed) => applyGooglePlace(f.setBilling, parsed, f.regionSet)}
                errors={billingErrors}
                {...region}
              />
              <PaymentSection
                groups={payGroups}
                activeKey={payment.activeKey}
                onPick={payment.pick}
                panelFor={panelFor}
                disabled={f.submitting}
                covered={payment.covered}
                before={
                  <>
                    <StoreCreditBox session={session} applied={f.storeCredit} onCheckoutSession={checkout.adoptSession} />
                    <CodBlockNote block={session?.codBlock} className="mb-[14px] text-[14px] text-sapil-ink-2" />
                  </>
                }
                emptyMessage={
                  optionsNotKnownYet(checkout.status) ? (
                    <PaymentOptionsLoading palette={SAPIL_PAYMENT_LOADING} announce={false} label={t("checkout.paymentLoading")} />
                  ) : (
                    <SapilNoOptions message={checkout.allPaymentHidden ? shared("checkout.pay.allHidden") : t("checkout.paymentNone")} />
                  )
                }
                kindsText={paymentKindsText(payKinds, locale, t)}
                payNow={
                  payment.selectedOpensHere ? (
                    <>
                      <CheckoutCta type="button" disabled={!f.canSubmit || f.submitting} busy={f.submitting || f.updating} onClick={payment.payNow} aria-describedby={f.payWait ? "pay-wait-note" : undefined}>
                        {payNowLabel}
                      </CheckoutCta>
                      {f.payWait ? (
                        // A greyed Pay says why (tester 2026-12-12).
                        <p id="pay-wait-note" className="mt-[8px] text-center text-[13px] text-sapil-muted">
                          {t(f.payWait === "failed" ? "checkout.cardFormDidNotLoad" : "checkout.waitingForCardForm")}
                        </p>
                      ) : null}
                    </>
                  ) : null
                }
              />

              {checkout.errorMsg ? (
                <p className="rounded-[14px] bg-sapil-p-peach py-[12px] px-[16px] text-[14px] text-sapil-sale" role="alert">
                  {checkout.errorMsg}
                  {checkout.status === "error" ? (
                    <>
                      {" "}
                      <button type="button" onClick={checkout.retry} className={cx(buttonClass("link"), "!text-[14px]")}>
                        {t("checkout.tryAgain")}
                      </button>
                    </>
                  ) : null}
                </p>
              ) : null}

              <CheckoutCta id="place-order" disabled={!f.canSubmit} hidden={payment.hideSubmit} busy={f.submitting || f.updating}>
                {submitLabel}
              </CheckoutCta>
              <p className="text-center text-[13px] text-sapil-muted">
                {richText(t("checkout.legal"), {
                  terms: policies.TERMS ? (
                    <SapilLink href={policies.TERMS} className="underline">
                      {t("checkout.terms")}
                    </SapilLink>
                  ) : (
                    t("checkout.terms")
                  ),
                  privacy: policies.PRIVACY ? (
                    <SapilLink href={policies.PRIVACY} className="underline">
                      {t("checkout.privacy")}
                    </SapilLink>
                  ) : (
                    t("checkout.privacy")
                  ),
                })}
              </p>
            </form>
          </GooglePlacesProvider>
        </div>

        <OrderSummary
            title={t("checkout.yourOrder")}
            open={f.summaryOpen}
            lines={summaryLines}
            extra={
              <>
                {giftLines}
                {/* Tiered offers, as on Swiss Arabian's checkout summary. */}
                <SapilPromoProgress surface="checkout" className="mt-[12px]" />
                {f.leftOutCount > 0 ? (
                  <p className="mt-[10px] text-[13px] text-sapil-ink-2">{t("checkout.leftOut", { count: f.leftOutCount })}</p>
                ) : null}
              </>
            }
            offers={
              // Offers applied to the order, right above the totals; its free gifts are already order lines.
              <SapilAppliedOffers snapshot={f.promoSnapshot} hideGifts />
            }
            promo={{
              value: coupon.value,
              onChange: coupon.setCode,
              onSubmit: (event) => void coupon.onApply(event),
              disabled: coupon.busy || !coupon.cartId,
              busy: coupon.busy,
              submitLabel: coupon.applying ? t("checkout.promoApplying") : t("checkout.promoApply"),
              codes: <SapilPromoCodes coupon={coupon} />,
              message: couponMessage,
            }}
            rewards={
              <>
                <SapilPointsBox quoteOverride={sessionPointsQuote} />
                <GiftCardBox
                  cards={f.giftCards}
                  currency={currency}
                  checkoutSessionId={session?.checkoutSessionId}
                  onCheckoutSession={checkout.adoptSession}
                />
              </>
            }
            rows={rows}
            grand={{
              label: showPayable ? t("checkout.toPay") : t("checkout.total"),
              ...grandParts,
              // Said once while a bag change is priced (tester 2026-12-12: the old total sat there silently).
              busyLabel: f.updating ? t("checkout.updatingTotal") : undefined,
            }}
            vatNote={
              tax?.kind === "INCLUDED"
                ? t("checkout.taxIncluded", { amount: money(tax.amount, currency), label: tax.name })
                : undefined
            }
            notes={
              <>
                <EarnNote preview={f.earnPreview.preview} />
                {f.warnings.map((warning) => (
                  <p key={warning} className="mt-[10px] text-[13px] text-sapil-ink-2" role="status">
                    {warning}
                  </p>
                ))}
              </>
            }
            trust={trust}
            LinkComponent={SapilLink}
          />
      </div>
      </div>
      {checkout.orderChanges ? (
        // The same decision dialog as Swiss Arabian, in Sapil's look (shared brand tokens).
        <OrderChangedModal
          changes={checkout.orderChanges}
          onConfirm={checkout.confirmOrderChanges}
          onReview={checkout.dismissOrderChanges}
          onBackToBag={() => {
            checkout.dismissOrderChanges();
            router.push("/cart");
          }}
        />
      ) : null}
    </WalletFieldsCheckProvider>
    </WalletOrderPlacementProvider>
  );
}
