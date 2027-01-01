"use client";

import { Fragment, type ChangeEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { PhoneNumberField } from "@/components/ui/PhoneNumberField";
import {
  regionChoices,
  type CountryRegionSet,
  type TownChoice,
} from "@/features/account/utils/addressRegions";
import {
  regionLabel,
  regionSetLabels,
} from "@/features/account/utils/addressDisplay";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { countryLabel } from "@/features/account/utils/addressDisplay";
import { PlacesAddressInput } from "@/lib/google/PlacesAddressInput";
import type { ParsedStreetAddress } from "@/lib/google/parseGooglePlace";
import {
  addressGrid,
  cbox,
  cboxHead,
  fld,
  fldFull,
  fldHint,
  fldSelectLabel,
  fldSelectRoot,
  fldSelectTrigger,
} from "@/styles/checkoutChrome";
import { Select } from "@/components/ui/select/Select";
import { AddressPartField } from "./AddressPartField";
import { FieldErrorText, fieldErrorId, fieldErrorProps, useFieldErrorMap } from "./FieldErrors";
import type { AddressFields, AddressParts } from "../../utils/addressSnapshot";
import { checkoutFieldRules, type CheckoutFieldRules, type ExtraAddressField } from "../../utils/checkoutFields";
import { FULL_WIDTH, fieldWidths } from "../../utils/fieldWidths";
import { NameFields } from "./NameFields";
import { addressNeedsCity, STREET_MIN_LENGTH } from "../../utils/savedAddressComplete";
import { TownInput } from "@/features/account/components/TownInput";
import { postalCodeFormat } from "@/features/account/utils/addressFormats";
import { addressLinesFromParts, placesOfRegion, type AddressPartKey } from "@/features/account/utils/addressRegions";

type FieldBind = {
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
};

type CheckoutDeliveryProps = {
  shipping: AddressFields;
  bind: (field: keyof AddressFields) => FieldBind;
  /** The region (emirate) chosen in the dropdown. */
  onRegion: (value: string) => void;
  onPhone: (phone: string) => void;
  onAddress1: (value: string) => void;
  onPlace: (parsed: ParsedStreetAddress) => void;
  /** A town chosen in the City field, with its region. */
  onTown?: (town: TownChoice) => void;
  countryCode: string;
  regionSet: CountryRegionSet | null;
  /**
   * A market that delivers to several countries (UAE-G825): the countries it delivers to, shown as
   * a required Country choice that drives regions, postcode, phone code, delivery and payment.
   * Absent for a one-country market (no field).
   */
  destinations?: ReadonlyArray<string> | null;
  onDestination?: (countryCode: string) => void;
  /** Which of the optional fields are asked for here; absent: the checkout as it always was. */
  rules?: CheckoutFieldRules;
  /** The country's address-format parts typed so far (UAE-G827). */
  parts?: AddressParts;
  onPart?: (key: AddressPartKey, value: string) => void;
  beforeFields?: ReactNode;
  /** A saved-address picker: shown first, where the address starts. */
  addressPicker?: ReactNode;
  /**
   * The chosen saved address, shown instead of the name, phone and address fields (they would
   * only repeat it). Absent: the fields, for a new address.
   */
  savedAddress?: ReactNode;
  /** Required fields the chosen saved address does not hold: asked for under it. */
  savedAddressLacks?: readonly ExtraAddressField[];
};

export function CheckoutDelivery({
  shipping,
  bind,
  onRegion,
  onPhone,
  onAddress1,
  onPlace,
  onTown,
  countryCode,
  regionSet,
  destinations,
  onDestination,
  rules = checkoutFieldRules(null, { countryCode, severalCountries: false }),
  parts,
  onPart,
  beforeFields,
  addressPicker,
  savedAddress,
  savedAddressLacks = [],
}: CheckoutDeliveryProps) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const region = regionSet ? regionSetLabels(regionSet, t) : null;
  // Fields Place order found incomplete: text under each, tied to its control (UAE-G883).
  const errorsByName = useFieldErrorMap();
  const err = (name: string) => fieldErrorProps(errorsByName, name);
  const regionError = { error: errorsByName["delEmirate"] ?? null, errorId: fieldErrorId("delEmirate") };
  const countryError = { error: errorsByName["delCountry"] ?? null, errorId: fieldErrorId("delCountry") };
  const phoneError = { error: errorsByName["delPhone"] ?? null };
  // The country's address format (UAE-G827): a filled-in address that does not read back into its
  // parts stays editable in the classic lines.
  const hasParts = Object.keys(parts ?? {}).length > 0;
  const formatFields = regionSet?.format && (hasParts || !shipping.address1.trim()) ? regionSet.format : null;
  const places = placesOfRegion(regionSet, shipping.emirate);
  // A country's own address format makes the second line from its parts (building, floor, flat). A
  // required second line is asked for only when those parts can leave it empty, and do.
  const formatNeedsLine2 =
    rules.address2 === "REQUIRED" &&
    Boolean(formatFields) &&
    !formatFields?.some((field) => field.key === "address2" || (field.key === "building" && field.required)) &&
    !addressLinesFromParts(parts ?? {}).address2;
  // A postcode the market requires and the country's own format does not ask for comes last.
  const addedPostal =
    rules.postalCode === "REQUIRED" && !formatFields?.some((field) => field.key === "postalCode");
  const shownKeys = formatFields
    ? ["region", ...formatFields.map((field) => field.key), ...(formatNeedsLine2 ? ["address2"] : []), ...(addedPostal ? ["postalCode"] : [])]
    : ["address1", "city", "region", "postalCode"];
  const widths = fieldWidths(shownKeys.filter((key) => key !== "postalCode" || rules.postalCode !== "HIDDEN"));
  const widthOf = (key: string) => widths[key] ?? FULL_WIDTH;
  // The fields of the classic form and the region choice, shared by both layouts below.
  const address1Field = (
    <label className={fldFull}>
              <span>{t("checkout.form.address1")}</span>
              <PlacesAddressInput
                name="delAddr1"
                required
                minLength={STREET_MIN_LENGTH}
                {...err("delAddr1")}
                placeholder={t("address.streetPlaceholder")}
                value={shipping.address1}
                countryCode={countryCode}
                onChange={onAddress1}
                onResolved={onPlace}
              />
              <FieldErrorText name="delAddr1" />
            </label>
  );
  const address2Field = rules.address2 === "HIDDEN" ? null : (
    <ExtraField
      name="delAddr2"
      label={t("checkout.form.address2")}
      required={rules.address2 === "REQUIRED"}
      autoComplete="address-line2"
      placeholder={t("checkout.form.address2Placeholder")}
      {...bind("address2")}
    />
  );
  const companyField = rules.company === "HIDDEN" ? null : (
    <ExtraField
      name="delCompany"
      label={t("checkout.form.company")}
      required={rules.company === "REQUIRED"}
      autoComplete="organization"
      {...bind("company")}
    />
  );
  const cityNeeded = addressNeedsCity(regionSet);
  const cityField = (
    <label className={`${fld} ${widthOf("city")}`}>
              <span>
                {t("address.city")}
                {cityNeeded ? null : (
                  <>
                    {" "}
                    <span className={fldHint}>{t("checkout.form.optional")}</span>
                  </>
                )}
              </span>
              <TownInput
                regionSet={regionSet}
                region={shipping.emirate}
                onTown={onTown}
                countryCode={countryCode}
                name="delCity"
                aria-label={t("address.city")}
                required={cityNeeded}
                autoComplete="address-level2"
                {...bind("city")}
                {...err("delCity")}
              />
              <FieldErrorText name="delCity" />
            </label>
  );
  // The country's regions (admin Settings → Address regions); a country without a list takes the
  // region as optional text, so its addresses can always be completed.
  const regionField = (
    regionSet ? (
              <div className={`flex min-w-0 flex-col gap-1.5 ${widthOf("region")}`}>
              <Select
                label={region?.label ?? t("address.kind.region")}
                placeholder={
                  region?.placeholder ?? t("address.kind.regionSelect")
                }
                name="delEmirate"
                required
                autoComplete="address-level1"
                value={bind("emirate").value}
                options={regionChoices(regionSet, bind("emirate").value).map(
                  (name) => ({
                    value: name,
                    label: regionLabel(countryCode, name, t),
                  }),
                )}
                onChange={onRegion}
                className={fldSelectRoot}
                labelClassName={fldSelectLabel}
                triggerClassName={fldSelectTrigger}
                invalid={Boolean(regionError.error)}
                describedBy={regionError.error ? regionError.errorId : undefined}
              />
              <FieldErrorText name="delEmirate" />
              </div>
            ) : (
              <label className={`${fld} ${widthOf("region")}`}>
                <span>
                  {t("address.kind.region")}{" "}
                  <span className={fldHint}>{t("checkout.form.optional")}</span>
                </span>
                <input
                  type="text"
                  name="delEmirate"
                  autoComplete="address-level1"
                  {...bind("emirate")}
                />
              </label>
            )
  );
  const postalFormat = postalCodeFormat(countryCode);
  const postalField = rules.postalCode === "HIDDEN" ? null : (
    <ExtraField
      name="delPostal"
      className={savedAddress ? FULL_WIDTH : widthOf("postalCode")}
      label={t(countryCode === "US" ? "checkout.form.zip" : "checkout.form.postal")}
      required={rules.postalCode === "REQUIRED"}
      autoComplete="postal-code"
      pattern={postalFormat?.pattern}
      placeholder={postalFormat?.example}
      inputMode={postalFormat?.numeric ? "numeric" : undefined}
      {...bind("postalCode")}
    />
  );
  const extraFields: Record<ExtraAddressField, ReactNode> = {
    company: companyField,
    address2: address2Field,
    postalCode: postalField,
  };
  return (
    <section className={cbox}>
      <header className={cboxHead}>
        <h2>{t("orders.delivery")}</h2>
      </header>
      <div className={addressGrid} data-address-fields>
        {beforeFields}
        {destinations && destinations.length > 0 ? (
          <Select
            label={t("address.country")}
            placeholder={t("checkout.questions.chooseCountry")}
            name="delCountry"
            required
            autoComplete="country"
            value={countryCode}
            options={destinations.map((code) => ({ value: code, label: countryLabel(code, locale) }))}
            onChange={(code) => onDestination?.(code)}
            className={`${fldSelectRoot} col-span-full`}
            labelClassName={fldSelectLabel}
            triggerClassName={fldSelectTrigger}
            invalid={Boolean(countryError.error)}
            describedBy={countryError.error ? countryError.errorId : undefined}
          />
        ) : null}
        <FieldErrorText name="delCountry" className="col-span-full -mt-2" />
        {addressPicker}
        {savedAddress ?? (
          <>
            <NameFields prefix="del" {...bind("fullName")} />
            {companyField}
            {/* Not a <label>: it would name the country button, not the number (U109). */}
            <div className={fldFull}>
              <span>{t("checkout.form.phone")}</span>
              <PhoneNumberField
                renderLabel={false}
                label={t("checkout.form.phone")}
                id="delPhone"
                name="delPhone"
                required
                value={shipping.phone}
                error={phoneError.error ?? undefined}
                onChange={onPhone}
                defaultCountry={destinations ? countryCode || null : undefined}
              />
            </div>
            {formatFields ? (
              // The country's own address format (UAE-G827): the region first, then its parts in order.
              <>
                {regionField}
                {formatFields.map((field) =>
                  field.key === "address1"
                    ? <Fragment key={field.key}>{address1Field}</Fragment>
                    : field.key === "address2"
                      ? <Fragment key={field.key}>{address2Field}</Fragment>
                      : field.key === "city"
                        ? <Fragment key={field.key}>{cityField}</Fragment>
                        : field.key === "postalCode"
                          ? <Fragment key={field.key}>{postalField}</Fragment>
                          : (
                            <AddressPartField
                              key={field.key}
                              prefix="del"
                              field={field}
                              value={parts?.[field.key] ?? ""}
                              countryCode={countryCode}
                              places={places}
                              className={widthOf(field.key)}
                              onChange={(value) => onPart?.(field.key, value)}
                            />
                          ),
                )}
                {formatNeedsLine2 ? address2Field : null}
                {addedPostal ? postalField : null}
              </>
            ) : (
              <>
                {address1Field}
                {address2Field}
                {cityField}
                {regionField}
                {postalField}
              </>
            )}
          </>
        )}
        {savedAddress ? savedAddressLacks.map((field) => <Fragment key={field}>{extraFields[field]}</Fragment>) : null}
      </div>
    </section>
  );
}

/** One field a market can hide, offer or require (company, second address line, postcode). */
function ExtraField({
  name,
  label,
  required,
  className = FULL_WIDTH,
  ...input
}: {
  name: string;
  label: string;
  /** Its share of the row; a whole one unless said otherwise. */
  className?: string;
  required: boolean;
  autoComplete: string;
} & Pick<InputHTMLAttributes<HTMLInputElement>, "placeholder" | "pattern" | "inputMode"> &
  FieldBind) {
  const t = useShopCopy();
  const errorsByName = useFieldErrorMap();
  return (
    <label className={`${fld} ${className}`}>
      <span>
        {label}
        {required ? null : (
          <>
            {" "}
            <span className={fldHint}>{t("checkout.form.optional")}</span>
          </>
        )}
      </span>
      <input type="text" name={name} required={required} {...input} {...fieldErrorProps(errorsByName, name)} />
      <FieldErrorText name={name} />
    </label>
  );
}
