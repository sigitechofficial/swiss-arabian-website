"use client";

import { ShoppingBag } from "lucide-react";
import { townFields } from "../utils/checkoutPrefill";
import { StateIcon } from "@/components/ui/StateIcon";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { SavedAddressPicker } from "./SavedAddressPicker";
import { SavedAddressSummary } from "./SavedAddressSummary";
import { fldSelectLabel, fldSelectRoot, fldSelectTrigger } from "@/styles/checkoutChrome";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { BagLineNotices } from "@/features/cart/components/BagLineNotices";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useCartStore } from "@/stores/useCartStore";
import { MissThisSlot, MissThisSwiper } from "@/features/cart/components/MissThisSwiper";
import { FieldErrorsProvider, fieldErrorId } from "./checkout/FieldErrors";
import {
  checkoutCrumbsList,
  collectionHeadFlush,
  crumbs,
  doneTitle,
  pageTitle,
  stateEyebrow,
} from "@/styles/shopChrome";
import { pageContainer } from "@/styles/siteChrome";
import {
  checkoutCta,
  checkoutCtaInline,
  checkoutEmpty,
  checkoutForm,
  checkoutHead,
  checkoutLayout,
  checkoutSummaryChevron,
  checkoutSummaryToggle,
  checkoutSummaryToggleAttached,
  checkoutSummaryToggleTotal,
  payCodNote,
} from "@/styles/checkoutChrome";
import { GooglePlacesProvider } from "@/lib/google/GooglePlacesProvider";
import { CheckoutBilling } from "./checkout/CheckoutBilling";
import { CheckoutLoading } from "./CheckoutLoading";
import { CheckoutContact } from "./checkout/CheckoutContact";
import { CheckoutDelivery } from "./checkout/CheckoutDelivery";
import { CheckoutMarketingBoxes } from "./checkout/CheckoutMarketingBoxes";
import { CheckoutPayment } from "./checkout/CheckoutPayment";
import { CodBlockNote } from "./checkout/CodBlockNote";
import { OrderLimitNote } from "./checkout/OrderLimitNote";
import { CheckoutQuestions } from "./checkout/CheckoutQuestions";
import { OrderChangedModal } from "./OrderChangedModal";
import { CheckoutShippingMethod } from "./checkout/CheckoutShippingMethod";
import { CheckoutSummary } from "./checkout/CheckoutSummary";
import { useCheckoutForm } from "../hooks/useCheckoutForm";
import { CHECKOUT_FORM_ID, WalletFieldsCheckProvider, WalletOrderPlacementProvider } from "../context/WalletOrderPlacement";
import { BusyAmount } from "@/components/ui/BusyContent";
import { checkoutCtaLabel } from "../utils/checkoutCtaLabel";
import { StoreCreditOption } from "@/features/storeCredit/components/StoreCreditOption";

export function CheckoutPageView() {
  const t = useShopCopy();
  // Every item is held: the bag is not empty, but there is nothing to order.
  const noneOrderable = useCartStore((s) => s.lines.length === 0 && s.unavailableLines.length > 0);
  const router = useLocaleRouter();
  const {
    checkout,
    session,
    countryCode,
    regionSet,
    destinations,
    chooseDestination,
    fieldRules,
    emailRequired,
    savedAddressLacks,
    marketingBoxes,
    marketing,
    setMarketingChoice,
    shippingParts,
    setShippingPart,
    testData,
    fillTestData,
    email,
    setEmail,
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
    summaryLines,
    leftOutCount,
    updating,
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
    storeCredit,
    amountPayable,
    payableRounding,
    warnings,
    earnPreview,
    submitting,
    payLang,
    tabbyPrescore,
    tamaraPrecheck,
    canSubmit,
    payWait,
    ctaKind,
    isEmpty,
    nothingOrderable,
    hasUnavailable,
    showLayout,
    bindShipping,
    bindBilling,
    applyPlaceToShipping,
    applyPlaceToBilling,
    billingParts,
    setBillingPart,
    typeShippingLine,
    typeBillingLine,
    handleSubmit,
    placeOrderForWallet,
    walletFieldsCheck,
    fieldErrors,
    fieldLabels,
    addressChoices,
    activeAddressId,
    activeSavedAddress,
    chooseSavedAddress,
    onFieldLeft,
  } = useCheckoutForm();
  const errorNames = Object.keys(fieldErrors);
  /** One line of the summary: the problem, with its field's name where it doesn't say it. Billing has
   * the same fields as delivery, so its lines say which section they are in. */
  const errorItem = (name: string): string => {
    const label = fieldLabels[name];
    const problem = fieldErrors[name] ?? "";
    const line = label ? t("checkout.errors.item", { field: label, problem }) : problem;
    return name.startsWith("bill")
      ? t("checkout.errors.item", { field: t("checkout.form.billingTitle"), problem: line })
      : line;
  };
  // What is due, from the checkout quote; null until it arrives.
  const amountShown = amountPayable ?? total;
  const ctaLabel = checkoutCtaLabel({ kind: ctaKind, updating, amount: amountShown, currency, t });

  return (
    // Apple Pay / Google Pay (Stripe) inside the payment step ask the checkout for their order.
    <WalletOrderPlacementProvider value={placeOrderForWallet}>
    <WalletFieldsCheckProvider value={walletFieldsCheck}>
    {/* Nothing heavier than medium at checkout (owner's rule, app/globals.css). */}
    <div data-weight-cap="">
      <section
        className={collectionHeadFlush}
        aria-labelledby="checkout-heading"
      >
        <div className={pageContainer}>
          {/* The site's breadcrumb, as on collection, product and bag pages (user, 2026-12-15;
              replaces C115's step line under the title). */}
          <nav className={crumbs} aria-label={t("account.breadcrumbNav")}>
            <ol className={checkoutCrumbsList} role="list">
              <li>
                <LocaleLink href="/">{t("home")}</LocaleLink>
              </li>
              <li>
                <LocaleLink href="/cart">{t("nav.bag")}</LocaleLink>
              </li>
              <li aria-current="page">{t("pages.title.checkout")}</li>
            </ol>
          </nav>
          <header className={checkoutHead}>
            <h1 className={pageTitle} id="checkout-heading">
              {t("pages.title.checkout")}
            </h1>
          </header>

          {/* Which items are left out, and why: from the bag as it is now (821, 828). */}
          <BagLineNotices className="mb-6" heldInDialog={{ active: true }} />

          {showLayout ? (
            <div className={checkoutLayout}>
              <button
                type="button"
                className={`${checkoutSummaryToggle} ${checkoutSummaryToggleAttached}`}
                aria-expanded={summaryOpen}
                aria-controls="checkout-summary"
                onClick={() => setSummaryOpen((v) => !v)}
              >
                <span>{t("orders.summary")}</span>
                <span className={checkoutSummaryToggleTotal} dir="ltr">
                  <BusyAmount amount={amountShown} currency={currency} busy={updating} />
                  <i className={checkoutSummaryChevron} aria-hidden="true" />
                </span>
              </button>

              <GooglePlacesProvider>
                <form
                  id={CHECKOUT_FORM_ID}
                  className={checkoutForm}
                  noValidate
                  onSubmit={handleSubmit}
                  onBlur={onFieldLeft}
                >
                  <FieldErrorsProvider errors={fieldErrors}>
                  {errorNames.length > 0 ? (
                    // Read out when Place order finds fields to fix (UAE-G883); each links to its field.
                    <div role="alert" className="rounded-[var(--radius-lg,4px)] border border-[var(--sa-action-danger)] bg-white px-4 py-3 text-label text-[var(--ink)]">
                      <p className="m-0 font-semibold">{t("checkout.errors.summary", { count: errorNames.length })}</p>
                      <ul className="m-0 mt-1 list-disc ps-5">
                        {errorNames.map((name) => (
                          <li key={name}>
                            <a href={`#${fieldErrorId(name)}`} className="text-[var(--ink)] underline underline-offset-2">
                              {errorItem(name)}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  <OrderLimitNote
                    session={session}
                    className="m-0 rounded-[var(--radius-lg,4px)] border border-copper bg-white px-4 py-3 text-label text-[var(--ink)]"
                  />
                  {/* One block: the rows sit close together. To the contact card it keeps the page's own gap
                      between sections, like every other section (owner, 2026-12-29); -4px takes off the
                      sideways row's own bottom room. */}
                  <div className="-mb-1 empty:hidden">
                    {missThis.length ? (
                      <MissThisSwiper
                        products={missThis}
                        addingSlug={null}
                        onAdd={(p) => void addFromCheckout(p)}
                        canAdd={canAddToOrder}
                      />
                    ) : missThisLoading ? (
                      <MissThisSlot />
                    ) : null}
                    {missThisSections.map((section) => (
                      <MissThisSwiper
                        key={section.id}
                        title={section.title}
                        products={section.products}
                        addingSlug={null}
                        onAdd={(p) => void addFromCheckout(p)}
                        canAdd={canAddToOrder}
                      />
                    ))}
                  </div>

                  <CheckoutContact
                    email={email}
                    onEmail={setEmail}
                    emailRequired={emailRequired}
                    afterFields={<CheckoutMarketingBoxes boxes={marketingBoxes} ticked={marketing} onChange={setMarketingChoice} />}
                    beforeFields={
                      testData ? (
                        <div className="col-span-full flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-md border border-dashed border-[var(--line,#d9ccb4)] px-3 py-2 text-label text-[var(--ink-2,#5b5148)]">
                          {/* Longer languages wrap the button under the words, never past the card (owner, FR 375, 2026-12-19). */}
                          <span className="min-w-0 flex-[1_1_12rem]">{t("checkout.testData.note")}</span>
                          <button
                            type="button"
                            className="shrink-0 rounded-full border border-copper px-3 py-1 font-medium text-copper hover:bg-[rgba(140,68,53,0.06)]"
                            onClick={fillTestData}
                          >
                            {t("checkout.testData.fill")}
                          </button>
                        </div>
                      ) : null
                    }
                  />
                  <CheckoutDelivery
                    shipping={shipping}
                    bind={bindShipping}
                    onRegion={(emirate) => setShipping((prev) => ({ ...prev, emirate }))}
                    onPhone={(phone) =>
                      setShipping((prev) => ({ ...prev, phone }))
                    }
                    onAddress1={typeShippingLine}
                    onPlace={applyPlaceToShipping}
                    onTown={(town) => setShipping((prev) => ({ ...prev, ...townFields(town) }))}
                    countryCode={countryCode}
                    regionSet={regionSet}
                    destinations={destinations}
                    onDestination={chooseDestination}
                    rules={fieldRules}
                    parts={shippingParts}
                    onPart={setShippingPart}
                    addressPicker={
                      <SavedAddressPicker
                        choices={addressChoices}
                        value={activeAddressId}
                        onChoose={chooseSavedAddress}
                        className={`${fldSelectRoot} col-span-full`}
                        labelClassName={fldSelectLabel}
                        triggerClassName={fldSelectTrigger}
                      />
                    }
                    savedAddress={
                      activeSavedAddress ? (
                        <SavedAddressSummary address={activeSavedAddress} countryCode={countryCode} />
                      ) : undefined
                    }
                    savedAddressLacks={savedAddressLacks}
                  />
                  <CheckoutQuestions
                    questions={questions}
                    answers={answers}
                    onAnswer={setAnswer}
                  />
                  <CheckoutShippingMethod
                    methods={checkout.deliveryMethods}
                    selectedId={checkout.selectedDeliveryId}
                    status={checkout.status}
                    submitting={submitting}
                    currency={currency}
                    onSelect={(id) => void checkout.chooseDelivery(id)}
                    pickup={{
                      sessionId: checkout.session?.checkoutSessionId ?? null,
                      countryCode: checkout.session?.context?.countryCode ?? null,
                      city: shipping.city || shipping.emirate,
                      chosen: checkout.session?.selectedDeliveryMethod?.pickupPoint ?? null,
                      onChoose: checkout.chooseDelivery,
                    }}
                  />
                  <CheckoutBilling
                    billingSame={billingSame}
                    onBillingSame={setBillingSame}
                    billing={billing}
                    bind={bindBilling}
                    onRegion={(emirate) => setBilling((prev) => ({ ...prev, emirate }))}
                    onAddress1={typeBillingLine}
                    onPlace={applyPlaceToBilling}
                    onTown={(town) => setBilling((prev) => ({ ...prev, ...townFields(town) }))}
                    countryCode={countryCode}
                    regionSet={regionSet}
                    parts={billingParts}
                    onPart={setBillingPart}
                    postalRequired={fieldRules.postalCode === "REQUIRED"}
                  />
                  <CheckoutPayment
                    methods={checkout.paymentMethods}
                    countryCode={countryCode}
                    selectedId={checkout.selectedPaymentId}
                    status={checkout.status}
                    submitting={submitting}
                    errorMsg={checkout.errorMsg}
                    allHidden={checkout.allPaymentHidden}
                    onRetry={checkout.retry}
                    onSelect={(id) => checkout.choosePayment(id)}
                    canSubmit={canSubmit}
                    payWait={payWait}
                    ctaLabel={ctaLabel}
                    updating={updating}
                    amountPayable={amountPayable}
                    currency={currency}
                    inlinePayment={checkout.inlinePayment}
                    inlineFormFailed={checkout.inlineFormFailed}
                    inlineFormIssue={checkout.inlineFormIssue}
                    onRetryInlineForm={checkout.retryInlineForm}
                    shopperEmail={email}
                    shopperName={shipping.fullName}
                    shopperPhone={shipping.phone}
                    tabbyPrescore={tabbyPrescore}
                    tabbyLang={payLang}
                    tamaraPrecheck={tamaraPrecheck}
                    before={
                      <>
                        <StoreCreditOption
                          session={session}
                          applied={storeCredit}
                          onCheckoutSession={checkout.adoptSession}
                        />
                        <CodBlockNote block={session?.codBlock} className={payCodNote} />
                      </>
                    }
                    onPayNow={() => {
                      const form = document.getElementById("checkout-form");
                      if (form instanceof HTMLFormElement) form.requestSubmit();
                    }}
                  />
                  </FieldErrorsProvider>
                </form>
              </GooglePlacesProvider>

              <CheckoutSummary
                open={summaryOpen}
                orderableLines={summaryLines}
                leftOutCount={leftOutCount}
                updating={updating}
                subtotal={subtotal}
                promoSnapshot={promoSnapshot}
                currency={currency}
                session={session}
                onCheckoutSession={checkout.adoptSession}
                discount={discount}
                shippingFee={shippingFee}
                deliveryUnavailable={deliveryUnavailable}
                shipDiscount={shipDiscount}
                tax={tax}
                total={total}
                amountPayable={amountPayable}
                payableRounding={payableRounding}
                giftCards={giftCards}
                storeCredit={storeCredit}
                warnings={warnings}
                earnPreview={earnPreview.preview}
              />
            </div>
          ) : null}

          {!showLayout && !hasUnavailable && !nothingOrderable && !isEmpty ? <CheckoutLoading /> : null}

          {hasUnavailable ? (
            <section className={checkoutEmpty}>
              <p className={stateEyebrow}>{t("checkout.blocked.eyebrow")}</p>
              <h2 className={doneTitle}>{t("checkout.blocked.unavailable")}</h2>
              <p>{t("checkout.blocked.unavailableBody")}</p>
              <LocaleLink
                className={`${checkoutCta} ${checkoutCtaInline}`}
                href="/cart"
              >
                <span>{t("checkout.orderChanged.backToBag")}</span>
              </LocaleLink>
            </section>
          ) : null}

          {nothingOrderable ? (
            <section className={checkoutEmpty}>
              <p className={stateEyebrow}>{t("checkout.blocked.eyebrow")}</p>
              <h2 className={doneTitle}>
                {t("checkout.blocked.notOnline")}
              </h2>
              <p>
                {t("checkout.blocked.notOnlineBody")}
              </p>
              <LocaleLink
                className={`${checkoutCta} ${checkoutCtaInline}`}
                href="/cart"
              >
                <span>{t("checkout.orderChanged.backToBag")}</span>
              </LocaleLink>
            </section>
          ) : null}

          {isEmpty ? (
            <section className={checkoutEmpty} id="checkout-empty">
              <StateIcon icon={ShoppingBag} />
              <p className={stateEyebrow}>{t(noneOrderable ? "checkout.blocked.eyebrow" : "checkout.empty.eyebrow")}</p>
              <h2 className={doneTitle}>{t(noneOrderable ? "checkout.orderChanged.nothingOrderable" : "checkout.empty.title")}</h2>
              <LocaleLink
                className={`${checkoutCta} ${checkoutCtaInline}`}
                href="/products"
              >
                <span>{t("checkout.empty.explore")}</span>
              </LocaleLink>
            </section>
          ) : null}
        </div>
      </section>
      {checkout.orderChanges ? (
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
    </div>
    </WalletFieldsCheckProvider>
    </WalletOrderPlacementProvider>
  );
}
