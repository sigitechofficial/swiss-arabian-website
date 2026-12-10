"use client";

import { countryUsesPostalCode } from "@/lib/address/postalCodes";
import type { ChangeEvent, ReactNode } from "react";
import { PhoneNumberField } from "@/components/ui/PhoneNumberField";
import {
  regionChoices,
  type CountryRegionSet,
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
  cbox,
  cboxGrid,
  cboxHead,
  fld,
  fldFull,
  fldHint,
  fldSelectLabel,
  fldSelectRoot,
  fldSelectTrigger,
} from "@/styles/checkoutChrome";
import { Select } from "@/components/ui/select/Select";
import type { AddressFields } from "../../utils/addressSnapshot";

type FieldBind = {
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
};

type CheckoutDeliveryProps = {
  email: string;
  onEmail: (value: string) => void;
  shipping: AddressFields;
  bind: (field: keyof AddressFields) => FieldBind;
  /** The region (emirate) chosen in the dropdown. */
  onRegion: (value: string) => void;
  onPhone: (phone: string) => void;
  onAddress1: (value: string) => void;
  onPlace: (parsed: ParsedStreetAddress) => void;
  countryCode: string;
  regionSet: CountryRegionSet | null;
  /**
   * A market that delivers to several countries (UAE-G825): the countries it delivers to, shown as
   * a required Country choice that drives regions, postcode, phone code, delivery and payment.
   * Absent for a one-country market (no field).
   */
  destinations?: ReadonlyArray<string> | null;
  onDestination?: (countryCode: string) => void;
  /** The postcode is required (a multi-country market delivering to a country that has postcodes). */
  postalRequired?: boolean;
  beforeFields?: ReactNode;
  /** A saved-address picker: shown right after the email, where the address starts. */
  addressPicker?: ReactNode;
  /**
   * The chosen saved address, shown instead of the name, phone and address fields (they would
   * only repeat it). Absent: the fields, for a new address.
   */
  savedAddress?: ReactNode;
};

export function CheckoutDelivery({
  email,
  onEmail,
  shipping,
  bind,
  onRegion,
  onPhone,
  onAddress1,
  onPlace,
  countryCode,
  regionSet,
  destinations,
  onDestination,
  postalRequired = false,
  beforeFields,
  addressPicker,
  savedAddress,
}: CheckoutDeliveryProps) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const region = regionSet ? regionSetLabels(regionSet, t) : null;
  return (
    <section className={cbox}>
      <header className={cboxHead}>
        <h2>{t("orders.delivery")}</h2>
      </header>
      <div className={cboxGrid}>
        {beforeFields}
        <label className={fldFull}>
          <span>{t("account.email")}</span>
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => onEmail(event.target.value)}
          />
        </label>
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
          />
        ) : null}
        {addressPicker}
        {savedAddress ?? (
          <>
            <label className={fldFull}>
              <span>{t("auth.fullName")}</span>
              <input
                type="text"
                name="delName"
                required
                autoComplete="name"
                placeholder={t("checkout.form.namePlaceholder")}
                {...bind("fullName")}
              />
            </label>
            {/* Not a <label>: it would name the country button, not the number (U109). */}
            <div className={fldFull}>
              <span>{t("checkout.form.phone")}</span>
              <PhoneNumberField
                variant="checkout"
                renderLabel={false}
                label={t("checkout.form.phone")}
                id="delPhone"
                name="delPhone"
                required
                value={shipping.phone}
                onChange={onPhone}
                defaultCountry={destinations ? countryCode || null : undefined}
              />
            </div>
            <label className={fldFull}>
              <span>{t("checkout.form.address1")}</span>
              <PlacesAddressInput
                name="delAddr1"
                required
                minLength={3}
                placeholder={t("address.streetPlaceholder")}
                value={shipping.address1}
                countryCode={countryCode}
                onChange={onAddress1}
                onResolved={onPlace}
              />
            </label>
            <label className={fldFull}>
              <span>
                {t("checkout.form.address2")}{" "}
                <span className={fldHint}>{t("checkout.form.optional")}</span>
              </span>
              <input
                type="text"
                name="delAddr2"
                autoComplete="address-line2"
                placeholder={t("checkout.form.address2Placeholder")}
                {...bind("address2")}
              />
            </label>
            <label className={fld}>
              <span>{t("address.city")}</span>
              <input
                type="text"
                name="delCity"
                aria-label={t("address.city")}
                required
                autoComplete="address-level2"
                {...bind("city")}
              />
            </label>
            {/* The country's regions (admin Settings → Address regions); a country without a list takes the
            region as optional text, so its addresses can always be completed. */}
            {regionSet ? (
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
              />
            ) : (
              <label className={fld}>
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
            )}
            {countryUsesPostalCode(countryCode) ? (
              <label className={fldFull}>
                <span>
                  {t("checkout.form.postal")}
                  {postalRequired ? null : (
                    <>
                      {" "}
                      <span className={fldHint}>{t("checkout.form.optional")}</span>
                    </>
                  )}
                </span>
                <input
                  type="text"
                  name="delPostal"
                  required={postalRequired}
                  aria-label={postalRequired ? t("checkout.form.postal") : t("checkout.form.postalOptional")}
                  autoComplete="postal-code"
                  {...bind("postalCode")}
                />
              </label>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
