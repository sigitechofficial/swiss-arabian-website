"use client";

import { Fragment, type ChangeEvent } from "react";
import { TownInput } from "@/features/account/components/TownInput";
import { postalCodeFormat } from "@/features/account/utils/addressFormats";
import { placesOfRegion, regionChoices, type AddressPartKey, type CountryRegionSet, type TownChoice } from "@/features/account/utils/addressRegions";
import { regionLabel, regionSetLabels } from "@/features/account/utils/addressDisplay";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { PlacesAddressInput } from "@/lib/google/PlacesAddressInput";
import type { ParsedStreetAddress } from "@/lib/google/parseGooglePlace";
import { addressGrid, cbox, cboxBody, cboxHead, fld, fldCheck, fldFull, fldHint, fldSelectLabel, fldSelectRoot, fldSelectTrigger } from "@/styles/checkoutChrome";
import { Select } from "@/components/ui/select/Select";
import { AddressPartField } from "./AddressPartField";
import { FieldErrorText, fieldErrorId, fieldErrorProps, useFieldErrorMap } from "./FieldErrors";
import { FULL_WIDTH, fieldWidths } from "../../utils/fieldWidths";
import { NameFields } from "./NameFields";
import type { AddressFields, AddressParts } from "../../utils/addressSnapshot";

type FieldBind = {
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
};

type CheckoutBillingProps = {
  billingSame: boolean;
  onBillingSame: (same: boolean) => void;
  billing: AddressFields;
  bind: (field: keyof AddressFields) => FieldBind;
  /** The region (emirate) chosen in the dropdown. */
  onRegion: (value: string) => void;
  onAddress1: (value: string) => void;
  onPlace: (parsed: ParsedStreetAddress) => void;
  /** A town chosen in the City field, with its region. */
  onTown?: (town: TownChoice) => void;
  countryCode: string;
  regionSet: CountryRegionSet | null;
  /** The country's address-format parts typed so far, as in delivery (UAE-G827). */
  parts?: AddressParts;
  onPart?: (key: AddressPartKey, value: string) => void;
  /** Delivery here requires the postcode, so billing does too: card banks check it (US ZIP code). */
  postalRequired?: boolean;
};

export function CheckoutBilling({
  billingSame,
  onBillingSame,
  billing,
  bind,
  onRegion,
  onAddress1,
  onPlace,
  onTown,
  countryCode,
  regionSet,
  parts,
  onPart,
  postalRequired = false,
}: CheckoutBillingProps) {
  const t = useShopCopy();
  const region = regionSet ? regionSetLabels(regionSet, t) : null;
  // Fields Place order found incomplete: text under each, tied to its control (as in delivery).
  const errorsByName = useFieldErrorMap();
  const err = (name: string) => fieldErrorProps(errorsByName, name);
  // The country's address format, as in delivery.
  const hasParts = Object.keys(parts ?? {}).length > 0;
  const formatFields = regionSet?.format && (hasParts || !billing.address1.trim()) ? regionSet.format : null;
  const places = placesOfRegion(regionSet, billing.emirate);
  const postalFormat = postalCodeFormat(countryCode);
  const widths = fieldWidths(
    formatFields
      ? ["region", ...formatFields.map((field) => field.key)]
      : ["address1", "address2", "city", "region", ...(postalRequired ? ["postalCode"] : [])],
  );
  const widthOf = (key: string) => widths[key] ?? FULL_WIDTH;
  const address1Field = (
    <label className={fldFull}>
      <span>{t("checkout.form.billingAddress1")}</span>
      <PlacesAddressInput
        name="billAddr1"
        required
        minLength={3}
        {...err("billAddr1")}
        placeholder={t("address.streetPlaceholder")}
        value={billing.address1}
        countryCode={countryCode}
        onChange={onAddress1}
        onResolved={onPlace}
      />
      <FieldErrorText name="billAddr1" />
    </label>
  );
  const address2Field = (
    <label className={fldFull}>
      <span>
        {t("checkout.form.billingAddress2")} <span className={fldHint}>{t("checkout.form.optional")}</span>
      </span>
      <input type="text" name="billAddr2" autoComplete="billing address-line2" {...bind("address2")} />
    </label>
  );
  const cityField = (
    <label className={`${fld} ${widthOf("city")}`}>
      <span>{t("address.city")}</span>
      <TownInput
        regionSet={regionSet}
        region={billing.emirate}
        onTown={onTown}
        countryCode={countryCode}
        name="billCity"
        aria-label={t("address.city")}
        required
        autoComplete="billing address-level2"
        {...bind("city")}
        {...err("billCity")}
      />
      <FieldErrorText name="billCity" />
    </label>
  );
  const regionField = regionSet ? (
    <div className={`flex min-w-0 flex-col gap-1.5 ${widthOf("region")}`}>
    <Select
      label={region?.label ?? t("address.kind.region")}
      placeholder={region?.placeholder ?? t("address.kind.regionSelect")}
      name="billEmirate"
      required
      autoComplete="billing address-level1"
      value={bind("emirate").value}
      options={regionChoices(regionSet, bind("emirate").value).map((name) => ({
        value: name,
        label: regionLabel(countryCode, name, t),
      }))}
      onChange={onRegion}
      className={fldSelectRoot}
      labelClassName={fldSelectLabel}
      triggerClassName={fldSelectTrigger}
      invalid={Boolean(errorsByName["billEmirate"])}
      describedBy={errorsByName["billEmirate"] ? fieldErrorId("billEmirate") : undefined}
    />
    <FieldErrorText name="billEmirate" />
    </div>
  ) : (
    <label className={`${fld} ${widthOf("region")}`}>
      <span>
        {t("address.kind.region")} <span className={fldHint}>{t("checkout.form.optional")}</span>
      </span>
      <input type="text" name="billEmirate" autoComplete="billing address-level1" {...bind("emirate")} />
    </label>
  );
  const postalLabel = t(countryCode === "US" ? "checkout.form.zip" : "checkout.form.postal");
  const postalField = (required: boolean) => (
    <label className={`${fld} ${widthOf("postalCode")}`}>
      <span>
        {postalLabel}
        {required ? null : (
          <>
            {" "}
            <span className={fldHint}>{t("checkout.form.optional")}</span>
          </>
        )}
      </span>
      <input
        type="text"
        name="billPostal"
        aria-label={postalLabel}
        required={required}
        autoComplete="billing postal-code"
        pattern={postalFormat?.pattern}
        placeholder={postalFormat?.example}
        inputMode={postalFormat?.numeric ? "numeric" : undefined}
        {...bind("postalCode")}
        {...err("billPostal")}
      />
      <FieldErrorText name="billPostal" />
    </label>
  );
  return (
    <section className={cbox}>
      <header className={cboxHead}>
        <h2>{t("checkout.form.billingTitle")}</h2>
      </header>
      <div className={cboxBody}>
        <label className={`${fldCheck} col-span-full`}>
          <input
            type="checkbox"
            id="billing-same"
            name="billingSame"
            checked={billingSame}
            onChange={(event) => onBillingSame(event.target.checked)}
          />
          <span>{t("checkout.form.billingSame")}</span>
        </label>
        {!billingSame ? (
          <div className={addressGrid} id="billing-fields" data-address-fields>
            <NameFields prefix="bill" {...bind("fullName")} />
            {formatFields ? (
              <>
                {regionField}
                {formatFields.map((field) => (
                  <Fragment key={field.key}>
                    {field.key === "address1" ? (
                      address1Field
                    ) : field.key === "address2" ? (
                      address2Field
                    ) : field.key === "city" ? (
                      cityField
                    ) : field.key === "postalCode" ? (
                      postalField(field.required)
                    ) : (
                      <AddressPartField
                        prefix="bill"
                        field={field}
                        value={parts?.[field.key] ?? ""}
                        countryCode={countryCode}
                        places={places}
                        className={widthOf(field.key)}
                        onChange={(value) => onPart?.(field.key, value)}
                      />
                    )}
                  </Fragment>
                ))}
              </>
            ) : (
              <>
                {address1Field}
                {address2Field}
                {cityField}
                {regionField}
                {postalRequired ? postalField(true) : null}
              </>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
