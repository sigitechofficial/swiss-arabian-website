"use client";

import { CheckoutDispatchLine } from "@/features/checkout/components/checkout/CheckoutDispatchLine";
import { PaymentBadge } from "@/components/payments/PaymentBadge";
import { WalletMark } from "@/features/checkout/components/checkout/CheckoutPayment";
import type { CheckoutFieldRules, ExtraAddressField } from "@/features/checkout/utils/checkoutFields";
import type { CheckoutMarketing, CheckoutMarketingChannel } from "@/features/checkout/types/checkout";
import { useCheckoutSignIn } from "@/features/checkout/hooks/useCheckoutSignIn";
import { useId, type ReactNode } from "react";
import { regionLabel as regionName } from "@/features/account/utils/addressDisplay";
import {
  regionChoices,
  type CountryRegionSet,
} from "@/features/account/utils/addressRegions";
import type {
  CheckoutAnswers,
  CheckoutQuestion,
  DeliveryMethodOption,
} from "@/features/checkout/types/checkout";
import { isBankTransferMethod } from "@/features/orders/utils/bankTransfer";
import type { PaymentStepKind } from "@/features/checkout/utils/methodLabels";
import { isPaymobWalletMethod, usesHostedRedirect } from "@/features/checkout/utils/methodLabels";
import {
  TEXT_ANSWER_MAX,
  countryQuestionOptions,
} from "@/features/checkout/utils/checkoutQuestions";
import type {
  PayGroup,
  PayRow,
} from "@/features/checkout/utils/paymentOptions";
import { isTabbyPaymentMethod } from "@/features/checkout/utils/tabby";
import { isTamaraPaymentMethod } from "@/features/checkout/utils/tamara";
import { PlacesAddressInput } from "@/lib/google/PlacesAddressInput";
import type { ParsedStreetAddress } from "@/lib/google/parseGooglePlace";
import { useShopTranslator } from "@/lib/i18n/ShopLocaleProvider";
import { intlLocale, type ShopLocale } from "@/lib/i18n/locales";
import {
  CardLogo,
  Checkbox,
  Field,
  FieldFrame,
  FieldGrid,
  RadioCardGroup,
  SelectField,
  fieldControlClass,
  type RadioCardOption,
} from "../../ui";
import { buttonClass } from "../../ui/Button";
import { cx } from "../../ui/shared";
import { useSapilCopy, type SapilTranslator } from "../../i18n/SapilCopy";
import { SapilPhoneField } from "../commerce/SapilPhoneField";
import { SapilLink, type SapilMoney } from "../commerce/shared";
import type { AddressErrors } from "./CheckoutParts";
import { deliveryDaysParts } from "@/lib/format/deliveryDays";

/*
 * Sapil's checkout in Swiss Arabian's layout: one page with Delivery,
 * Shipping method, Billing information and Payment, the order summary beside
 * it. Sapil's fonts, colours and controls; all logic stays in the shared hooks.
 */

/* ——— page head: title, "Bag · Details & payment" (the checkout header has "Back to bag", C118) ——— */

export function CheckoutTop() {
  const t = useSapilCopy();
  return (
    <section className="w-full max-w-[calc(1200px+2*var(--sapil-gut))] mx-auto px-sapil-gut pb-[4px]" aria-labelledby="checkout-heading">
      <header className="pt-[20px] mb-[16px] max-900:pt-[12px] max-900:mb-[12px]">
        {/* The site's breadcrumb above the title, as Swiss Arabian's checkout (owner 2027-01-02), drawn as the v2
            product page's: small, muted, slashes, the page itself a little darker. */}
        <nav aria-label={t("content.breadcrumb")}>
          <ol className="list-none flex flex-wrap items-center gap-[8px] m-0 p-0 text-[12px] leading-[18px] text-sapil-muted [&>li+li]:before:content-['/'] [&>li+li]:before:me-[8px] [&>li+li]:before:opacity-60">
            <li>
              <SapilLink href="/" className="hover:text-sapil-ink">
                {t("shopV2.home")}
              </SapilLink>
            </li>
            <li>
              <SapilLink href="/cart" className="hover:text-sapil-ink">
                {t("checkout.crumbBag")}
              </SapilLink>
            </li>
            <li aria-current="page" className="font-[500] text-sapil-ink-2">
              {t("checkout.title")}
            </li>
          </ol>
        </nav>
        <h1
          id="checkout-heading"
          className="mt-[14px] font-sapil-display font-[400] text-[clamp(23px,2.2vw,30px)] leading-[1.1] max-900:text-[23px]"
        >
          {t("checkout.title")}
        </h1>
      </header>
    </section>
  );
}

/* ——— a white form card with a heading (Swiss `.cbox`) ——— */

export function CheckoutBox({
  title,
  note,
  children,
  id,
}: {
  title: ReactNode;
  note?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  const headingId = useId();
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      // Swiss Arabian's `.cbox` (owner 2026-12-31): white, 8px corners, 16px inside (8px on phones).
      className="bg-sapil-white rounded-[8px] p-[16px] max-[767px]:p-[8px]"
    >
      <header className="mb-[12px]">
        <h2
          id={headingId}
          className="font-sapil-sans font-[500] text-[16px] leading-[1.25]"
        >
          {title}
        </h2>
        {note ? (
          <p className="mt-[4px] text-[14px] text-sapil-ink-2">{note}</p>
        ) : null}
      </header>
      {children}
    </section>
  );
}

/* ——— address line 1 with Google Places suggestions, in the Sapil field look ——— */

function AddressLineField({
  id,
  name,
  label,
  placeholder,
  value,
  onChange,
  onPlace,
  countryCode,
  error,
  autoComplete,
}: {
  id: string;
  name: string;
  label: ReactNode;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onPlace: (parsed: ParsedStreetAddress) => void;
  countryCode: string;
  error?: string;
  autoComplete: string;
}) {
  const errorId = `${id}-err`;
  return (
    <FieldFrame id={id} errorId={errorId} label={label} error={error} wide>
      <PlacesAddressInput
        id={id}
        name={name}
        required
        minLength={3}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        countryCode={countryCode}
        onChange={onChange}
        onResolved={onPlace}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={fieldControlClass(Boolean(error))}
      />
    </FieldFrame>
  );
}

export type CheckoutAddress = {
  fullName: string;
  company?: string;
  phone: string;
  address1: string;
  address2?: string;
  city: string;
  emirate: string;
  postalCode?: string;
};
type AddressField = keyof CheckoutAddress;

type RegionProps = {
  regionLabel: string;
  regionPlaceholder: string;
  regions: readonly string[];
  countryCode: string;
};

function RegionSelect({
  id,
  name,
  value,
  onChange,
  error,
  autoComplete,
  regionLabel,
  regionPlaceholder,
  regions,
  countryCode,
}: RegionProps & {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoComplete: string;
}) {
  const shopT = useShopTranslator();
  const t = useSapilCopy();
  // A country without a region list (admin Settings → Address regions) takes the region as
  // optional text, so its addresses can always be completed.
  if (regions.length === 0) {
    return (
      <Field
        id={id}
        name={name}
        label={regionLabel}
        optional={t("checkout.optional")}
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        error={error}
      />
    );
  }
  return (
    <SelectField
      id={id}
      name={name}
      label={regionLabel}
      autoComplete={autoComplete}
      value={value}
      onChange={onChange}
      error={error}
      required
      placeholder={regionPlaceholder}
      options={regionChoices({ regions } as CountryRegionSet, value).map(
        (region) => ({
          value: region,
          label: regionName(countryCode, region, shopT),
        }),
      )}
    />
  );
}

/* ——— Delivery: email, name, phone, address (Swiss order) ——— */

export function DeliverySection({
  email,
  onEmail,
  address,
  onField,
  onPlace,
  errors,
  before,
  addressPicker,
  savedAddress,
  rules,
  emailRequired,
  cityNeeded,
  savedAddressLacks,
  marketingBoxes,
  marketing,
  onMarketing,
  ...region
}: RegionProps & {
  /** Which fields this market asks for (admin: Settings → Checkout). */
  rules: CheckoutFieldRules;
  emailRequired: boolean;
  /** The delivery country's address form asks for a city. */
  cityNeeded: boolean;
  /** Required fields the chosen saved address does not hold: asked for under it. */
  savedAddressLacks: readonly ExtraAddressField[];
  /** Worded by the backend; never ticked beforehand. */
  marketingBoxes: CheckoutMarketing["boxes"];
  marketing: readonly CheckoutMarketingChannel[];
  onMarketing: (channel: CheckoutMarketingChannel, ticked: boolean) => void;
  email: string;
  onEmail: (value: string) => void;
  address: CheckoutAddress;
  onField: (field: AddressField, value: string) => void;
  onPlace: (parsed: ParsedStreetAddress) => void;
  errors: AddressErrors;
  /** test-site "fill test data" bar */
  before?: ReactNode;
  /** The shared saved-address chooser (D146): right after the email, where the address starts. */
  addressPicker?: ReactNode;
  /** The chosen saved address, shown instead of the address fields (they would only repeat it). */
  savedAddress?: ReactNode;
}) {
  const t = useSapilCopy();
  const signIn = useCheckoutSignIn();
  // The fields a market can hide, offer or require.
  const extra = (
    field: ExtraAddressField,
    props: { id: string; name: string; label: string; autoComplete: string; placeholder?: string },
  ) =>
    rules[field] === "HIDDEN" ? null : (
      <Field
        key={field}
        wide
        {...props}
        {...(rules[field] === "REQUIRED" ? { required: true } : { optional: t("checkout.optional") })}
        value={address[field] ?? ""}
        onChange={(event) => onField(field, event.target.value)}
        error={errors[field]}
      />
    );
  const extraFields: Record<ExtraAddressField, ReactNode> = {
    company: extra("company", { id: "ship-company", name: "delCompany", autoComplete: "organization", label: t("checkout.company") }),
    address2: extra("address2", {
      id: "ship-apt",
      name: "delAddr2",
      autoComplete: "address-line2",
      label: t("checkout.apartment"),
      placeholder: t("checkout.apartmentPlaceholder"),
    }),
    postalCode: extra("postalCode", { id: "ship-postal", name: "delPostal", autoComplete: "postal-code", label: t("checkout.postalCode") }),
  };
  return (
    <CheckoutBox title={t("checkout.sectionDelivery")}>
      {signIn.show ? (
        // A guest may sign in for their saved details and rewards, and come back here (D97).
        <p className="text-[14px] text-sapil-ink-2 mb-[14px]" data-checkout-sign-in>
          {t("checkout.haveAccount")}{" "}
          <SapilLink href={signIn.href} className={cx(buttonClass("link"), "!text-[14px] whitespace-nowrap")}>
            {t("checkout.signIn")}
          </SapilLink>
        </p>
      ) : null}
      {before}
      <FieldGrid data-address-fields>
        <Field
          id="co-email"
          name="email"
          type="email"
          wide
          autoComplete="email"
          label={t("checkout.email")}
          placeholder={t("checkout.emailPlaceholder")}
          value={email}
          onChange={(event) => onEmail(event.target.value)}
          error={errors.email}
          {...(emailRequired ? { required: true } : { optional: t("checkout.optional") })}
        />
        {marketingBoxes.map((box) => (
          <Checkbox
            key={box.channel}
            id={`co-marketing-${box.channel.toLowerCase()}`}
            name={`marketing-${box.channel.toLowerCase()}`}
            checked={marketing.includes(box.channel)}
            onChange={(event) => onMarketing(box.channel, event.target.checked)}
            className="col-span-full !mt-0"
          >
            {box.text}
          </Checkbox>
        ))}
        {addressPicker ? <div className="col-span-full">{addressPicker}</div> : null}
        {savedAddress ?? (
          <>
            <Field
              id="ship-name"
              name="delName"
              wide
              autoComplete="name"
              label={t("checkout.fullName")}
              placeholder={t("checkout.fullNamePlaceholder")}
              value={address.fullName}
              onChange={(event) => onField("fullName", event.target.value)}
              error={errors.fullName}
              required
            />
            {extraFields.company}
            <SapilPhoneField
              id="co-phone"
              name="delPhone"
              wide
              label={t("checkout.phone")}
              value={address.phone}
              onChange={(value) => onField("phone", value)}
              error={errors.phone}
            />
            <AddressLineField
              id="ship-street"
              name="delAddr1"
              label={t("checkout.street")}
              placeholder={t("checkout.streetSearchPlaceholder")}
              value={address.address1}
              onChange={(value) => onField("address1", value)}
              onPlace={onPlace}
              countryCode={region.countryCode}
              error={errors.address1}
              autoComplete="address-line1"
            />
            {extraFields.address2}
            <Field
              id="ship-area"
              name="delCity"
              autoComplete="address-level2"
              label={t("checkout.city")}
              placeholder={t("checkout.cityPlaceholder")}
              value={address.city}
              onChange={(event) => onField("city", event.target.value)}
              error={errors.city}
              {...(cityNeeded ? { required: true } : { optional: t("checkout.optional") })}
            />
            <RegionSelect
              id="ship-region"
              name="delEmirate"
              autoComplete="address-level1"
              value={address.emirate}
              onChange={(value) => onField("emirate", value)}
              error={errors.emirate}
              {...region}
            />
            {extraFields.postalCode}
          </>
        )}
        {savedAddress ? savedAddressLacks.map((field) => extraFields[field]) : null}
      </FieldGrid>
    </CheckoutBox>
  );
}

/* ——— Checkout questions (admin: Checkout questions) ——— */

/** The field id of a question, for focusing the first one to fix. */
export function questionFieldId(key: string): string {
  return `co-q-${key}`;
}

/**
 * The market's checkout questions, between Delivery and Shipping method.
 * Labels, options and hints arrive in the shopper's language and are shown as
 * given. Nothing renders when the market asks nothing.
 */
export function QuestionsSection({
  questions,
  answers,
  onAnswer,
  errors,
}: {
  questions: readonly CheckoutQuestion[];
  answers: CheckoutAnswers;
  onAnswer: (key: string, value: string) => void;
  /** inline errors by question key */
  errors: Readonly<Record<string, string | undefined>>;
}) {
  const t = useSapilCopy();
  if (questions.length === 0) return null;
  return (
    <CheckoutBox title={t("checkout.sectionQuestions")}>
      <FieldGrid>
        {questions.map((question) => {
          const id = questionFieldId(question.key);
          const name = `question-${question.key}`;
          const value = answers[question.key] ?? "";
          const error = errors[question.key];
          const optional = question.required
            ? undefined
            : t("checkout.optional");
          const help = question.help ?? undefined;
          if (question.type === "CHECKBOX") {
            const errorId = `${id}-err`;
            const helpId = `${id}-help`;
            return (
              <div
                key={question.key}
                className="col-span-full flex flex-col gap-[6px]"
              >
                <Checkbox
                  id={id}
                  name={name}
                  required={question.required}
                  checked={value === "true"}
                  onChange={(event) =>
                    onAnswer(
                      question.key,
                      event.target.checked ? "true" : "false",
                    )
                  }
                  aria-invalid={error ? true : undefined}
                  aria-describedby={
                    [help ? helpId : null, error ? errorId : null]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                  className="!mt-0"
                >
                  {question.label}
                  {optional ? (
                    <>
                      {" "}
                      <small className="[font-size:smaller] text-sapil-muted">
                        {optional}
                      </small>
                    </>
                  ) : null}
                </Checkbox>
                {help ? (
                  <small
                    id={helpId}
                    className="block text-[13px] text-sapil-ink-2"
                  >
                    {help}
                  </small>
                ) : null}
                {error ? (
                  <em
                    id={errorId}
                    className="block not-italic text-[13px] text-sapil-sale"
                  >
                    {error}
                  </em>
                ) : null}
              </div>
            );
          }
          if (question.type === "SELECT" || question.type === "COUNTRY") {
            const country = question.type === "COUNTRY";
            return (
              <SelectField
                key={question.key}
                id={id}
                name={name}
                wide
                label={question.label}
                optional={optional}
                help={help}
                value={value}
                onChange={(next) => onAnswer(question.key, next)}
                error={error}
                required={question.required}
                placeholder={
                  country
                    ? t("checkout.questionChooseCountry")
                    : t("checkout.questionChoose")
                }
                options={
                  // Countries: found by code, nationality words and short forms; suggested first (UAE-G671).
                  country
                    ? countryQuestionOptions(question.options ?? [], {
                        suggested: t("checkout.questionSuggestedCountries"),
                        all: t("checkout.questionAllCountries"),
                      })
                    : (question.options ?? [])
                }
                searchable={country}
              />
            );
          }
          return (
            <Field
              key={question.key}
              id={id}
              name={name}
              wide
              type={question.type === "DATE" ? "date" : "text"}
              maxLength={question.type === "TEXT" ? TEXT_ANSWER_MAX : undefined}
              label={question.label}
              optional={optional}
              help={help}
              value={value}
              onChange={(event) => onAnswer(question.key, event.target.value)}
              error={error}
              required={question.required}
            />
          );
        })}
      </FieldGrid>
    </CheckoutBox>
  );
}

/* ——— Shipping method ——— */

/** The method's estimate; numbers formatted by `lib/format/deliveryDays` (B13-4). */
export function etaText(
  method: DeliveryMethodOption,
  t: SapilTranslator,
  locale: string,
): string | undefined {
  const estimate = { min: method.metadata?.estimatedMinDays, max: method.metadata?.estimatedMaxDays };
  const parts = deliveryDaysParts(estimate, locale);
  if (!parts) return undefined;
  if (!parts.single) return t("checkout.etaRange", { min: parts.min, max: parts.max });
  return t("checkout.etaDays", { count: Math.trunc(Number(estimate.max ?? estimate.min)) });
}

/** A missing fee means "not priced yet" (backend guide: free / TBD), so no price is shown; only an explicit 0 is "Free". */
export function feeText(
  method: DeliveryMethodOption,
  currency: string | null,
  money: SapilMoney,
  t: SapilTranslator,
): string | undefined {
  if (method.estimatedFee == null || method.estimatedFee.trim() === "")
    return undefined;
  const fee = Number(method.estimatedFee);
  if (!Number.isFinite(fee)) return undefined;
  return fee > 0 ? money(fee, currency) : t("checkout.methodFree");
}

export function ShippingMethodSection({
  options,
  value,
  onChange,
  message,
  dispatchMethodCode,
  children,
}: {
  options: RadioCardOption[];
  value: string | null;
  onChange: (value: string) => void;
  /** loading / none */
  message: ReactNode;
  /** The chosen method's code: "Order within … for dispatch today" when it has a cut-off. */
  dispatchMethodCode?: string | null;
  /** More to choose for the chosen method: the point to collect from. */
  children?: ReactNode;
}) {
  const t = useSapilCopy();
  return (
    <CheckoutBox title={t("checkout.sectionShipping")}>
      {options.length ? (
        <RadioCardGroup
          name="deliveryMethod"
          aria-label={t("checkout.sectionShipping")}
          options={options}
          value={value ?? undefined}
          onValueChange={onChange}
        />
      ) : null}
      {options.length ? (
        <CheckoutDispatchLine methodCode={dispatchMethodCode} className="mt-[10px] text-[13px] text-sapil-ink-2" />
      ) : (
        <div className="text-[14px] text-sapil-ink-2" role="status">
          {message}
        </div>
      )}
      {children}
    </CheckoutBox>
  );
}

/* ——— Billing information ——— */

export function BillingSection({
  same,
  onSame,
  address,
  onField,
  onPlace,
  errors,
  ...region
}: RegionProps & {
  same: boolean;
  onSame: (same: boolean) => void;
  address: CheckoutAddress;
  onField: (field: AddressField, value: string) => void;
  onPlace: (parsed: ParsedStreetAddress) => void;
  errors: AddressErrors;
}) {
  const t = useSapilCopy();
  return (
    <CheckoutBox title={t("checkout.sectionBilling")}>
      <Checkbox
        id="billing-same"
        name="billingSame"
        checked={same}
        onChange={(event) => onSame(event.target.checked)}
        className="!mt-0"
      >
        {t("checkout.billingSameShort")}
      </Checkbox>
      {!same ? (
        <FieldGrid id="billing-fields" className="mt-[18px]" data-address-fields>
          <Field
            id="bill-name"
            name="billName"
            wide
            autoComplete="billing name"
            label={t("checkout.billingName")}
            placeholder={t("checkout.fullNamePlaceholder")}
            value={address.fullName}
            onChange={(event) => onField("fullName", event.target.value)}
            error={errors.fullName}
            required
          />
          <AddressLineField
            id="bill-street"
            name="billAddr1"
            label={t("checkout.street")}
            placeholder={t("checkout.streetSearchPlaceholder")}
            value={address.address1}
            onChange={(value) => onField("address1", value)}
            onPlace={onPlace}
            countryCode={region.countryCode}
            error={errors.address1}
            autoComplete="billing address-line1"
          />
          <Field
            id="bill-apt"
            name="billAddr2"
            wide
            autoComplete="billing address-line2"
            label={t("checkout.apartment")}
            optional={t("checkout.optional")}
            placeholder={t("checkout.apartmentPlaceholder")}
            value={address.address2 ?? ""}
            onChange={(event) => onField("address2", event.target.value)}
          />
          <Field
            id="bill-area"
            name="billCity"
            autoComplete="billing address-level2"
            label={t("checkout.city")}
            placeholder={t("checkout.cityPlaceholder")}
            value={address.city}
            onChange={(event) => onField("city", event.target.value)}
            error={errors.city}
            required
          />
          <RegionSelect
            id="bill-region"
            name="billEmirate"
            autoComplete="billing address-level1"
            value={address.emirate}
            onChange={(value) => onField("emirate", value)}
            error={errors.emirate}
            {...region}
          />
        </FieldGrid>
      ) : null}
    </CheckoutBox>
  );
}

/* ——— Payment ——— */

export function payTitle(row: PayRow, t: SapilTranslator): string {
  // One row per way to pay, never a provider's name (C90). Wallets first: their rows carry the
  // card provider's method (methodType CARD), which titled them "Credit or debit card" (QA-27).
  if (row.kind === "apple_pay") return t("checkout.payApple");
  if (row.kind === "google_pay") return t("checkout.payGoogle");
  if (row.kind === "card" || row.method?.methodType?.toUpperCase() === "CARD") {
    return t("checkout.payCard");
  }
  // Tabby: the approved name, already in the shopper's language (paymentGroups).
  if (row.method && isTabbyPaymentMethod(row.method)) return row.title;
  return row.method?.displayName ?? row.title;
}

export function isCashMethod(method: PayRow["method"]): boolean {
  return Boolean(
    method &&
    /\bcod\b|cash/i.test(
      `${method.providerCode} ${method.methodCode} ${method.displayName}`,
    ),
  );
}

export function payNote(row: PayRow, t: SapilTranslator): string | undefined {
  // D218 / UAE-G1230: the cards this market's account takes, set in the admin and named by the
  // backend's card catalogue: the shared row line, the same as on every brand.
  if (row.kind === "card") return row.sub;
  if (row.kind === "apple_pay") return t("checkout.payAppleNote");
  if (row.kind === "google_pay") return t("checkout.payGoogleNote");
  const method = row.method;
  if (!method) return row.sub;
  if (isTabbyPaymentMethod(method)) {
    if (row.tabbyState === "checking") return t("checkout.payTabbyChecking");
    if (row.tabbyState === "rejected") return row.tabbyMessage;
    // Tabby QA: no plan caption; the Tabby snippet below shows the plans.
    return undefined;
  }
  if (isTamaraPaymentMethod(method)) {
    if (row.tamaraState === "checking") return t("checkout.payTabbyChecking");
    if (row.tamaraState === "rejected") return row.tamaraMessage;
    return t("checkout.payTamaraNote");
  }
  if (isCashMethod(method)) return t("checkout.payCashNote");
  // The shared line, the same as on Swiss Arabian.
  if (isBankTransferMethod(method)) return row.sub;
  // Apple Pay / Google Pay paid on the gateway's own page (D195): the same line as Swiss Arabian's
  // (owner, 2026-12-14), never the gateway's name.
  if (isPaymobWalletMethod(method)) return t("checkout.payWalletPageNote");
  if (usesHostedRedirect(method)) return t("checkout.payRedirectNote");
  return undefined;
}

const PAY_KIND_KEY = {
  card: "checkout.payKindCard",
  tabby: "checkout.payKindTabby",
  tamara: "checkout.payKindTamara",
  bank: "checkout.payKindBank",
  cash: "checkout.payKindCash",
} as const;

/** "Card, Tabby or cash" from what the market offers; null until it is known. */
export function paymentKindsText(
  kinds: readonly PaymentStepKind[],
  locale: ShopLocale,
  t: SapilTranslator,
): string | null {
  if (!kinds.length) return null;
  const tag = intlLocale(locale);
  const list = new Intl.ListFormat(tag, { type: "disjunction" }).format(
    kinds.map((kind) => t(PAY_KIND_KEY[kind])),
  );
  return list.charAt(0).toLocaleUpperCase(tag) + list.slice(1);
}

export function PaymentSection({
  groups,
  activeKey,
  onPick,
  panelFor,
  disabled,
  covered,
  emptyMessage,
  kindsText,
  payNow,
  before,
}: {
  /** offered groups only (no "coming soon" rows) */
  groups: PayGroup[];
  activeKey: string | null;
  onPick: (row: PayRow) => void;
  /** card form / Tabby snippet / Tamara widget under the active row */
  panelFor: (row: PayRow) => ReactNode;
  disabled: boolean;
  covered: boolean;
  /** loading / none, when no method is on offer */
  emptyMessage: ReactNode;
  /** "Card, Tabby or cash" from the market's live methods */
  kindsText: string | null;
  /** Paymob's in-page form: the button that opens it */
  payNow?: ReactNode;
  /** Above the methods, also when nothing is left to pay (store credit). */
  before?: ReactNode;
}) {
  const t = useSapilCopy();
  const rows = groups.flatMap((group) => group.rows);
  return (
    <CheckoutBox
      id="checkout-payment"
      title={t("checkout.payment")}
      note={
        kindsText
          ? `${kindsText} · ${t("checkout.paymentSecure")}`
          : t("checkout.paymentSecure")
      }
    >
      {before}
      {covered ? (
        <p className="text-[14px] text-sapil-ok">
          {t("checkout.paymentCovered")}
        </p>
      ) : rows.length ? (
        <div className="flex flex-col gap-[20px]">
          {groups.map((group) => {
            const options: RadioCardOption[] = group.rows.map((row) => {
              const isTabby = Boolean(
                row.method && isTabbyPaymentMethod(row.method),
              );
              return {
                value: row.key,
                title: payTitle(row, t),
                description: payNote(row, t),
                logos:
                  // UAE-G1230: the cards this market takes (set in the admin), as on every brand;
                  // they were always Visa and Mastercard here.
                  row.kind === "card" && row.marks?.length ? (
                    <>
                      {row.marks.map((code) => (
                        <PaymentBadge key={code} code={code} decorative className="h-[22px]" />
                      ))}
                    </>
                  ) : isTabby ? (
                    <CardLogo kind="tabby" />
                  ) : row.wallets?.length ? (
                    // The wallets' own marks: Apple Pay, Google Pay, or both (Paymob, D195).
                    <>
                      {row.wallets.map((kind) => (
                        <WalletMark key={kind} kind={kind} />
                      ))}
                    </>
                  ) : undefined,
                panel: row.key === activeKey ? panelFor(row) : undefined,
                disabled: disabled || row.disabled,
              };
            });
            return (
              <div key={group.id}>
                <RadioCardGroup
                  name="payMethod"
                  aria-label={t("checkout.payment")}
                  options={options}
                  value={activeKey ?? ""}
                  onValueChange={(key) => {
                    const row = group.rows.find((r) => r.key === key);
                    if (row) onPick(row);
                  }}
                />
              </div>
            );
          })}
          {payNow}
        </div>
      ) : (
        <div className="text-[14px] text-sapil-ink-2" role="status">
          {emptyMessage}
        </div>
      )}
    </CheckoutBox>
  );
}

/* ——— place order ——— */

export function CheckoutCta({
  children,
  type = "submit",
  disabled,
  onClick,
  hidden,
  id,
  busy = false,
  "aria-describedby": describedBy,
}: {
  children: ReactNode;
  type?: "submit" | "button";
  disabled?: boolean;
  onClick?: () => void;
  hidden?: boolean;
  id?: string;
  /** The order is being placed or paid: a spinner beside the label (C105). */
  busy?: boolean;
  /** A note saying why it waits (the card form, tester 2026-12-12). */
  "aria-describedby"?: string;
}) {
  return (
    <button
      id={id}
      type={type}
      disabled={disabled}
      onClick={onClick}
      hidden={hidden}
      aria-busy={busy || undefined}
      aria-describedby={describedBy}
      className={cx(
        buttonClass("dark"),
        "w-full !h-[56px] !rounded-full !text-[15px]",
        busy && "inline-flex items-center justify-center gap-2.5",
      )}
    >
      {busy ? (
        <span
          aria-hidden="true"
          data-testid="cta-spinner"
          className="inline-block size-[1em] shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
        />
      ) : null}
      {children}
    </button>
  );
}
