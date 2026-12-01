"use client";

import type { ChangeEvent } from "react";
import { regionChoices, type CountryRegionSet } from "@/features/account/utils/addressRegions";
import { regionLabel, regionSetLabels } from "@/features/account/utils/addressDisplay";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { PlacesAddressInput } from "@/lib/google/PlacesAddressInput";
import type { ParsedStreetAddress } from "@/lib/google/parseGooglePlace";
import {cbox, cboxBody, cboxGrid, cboxHead, fld, fldCheck, fldFull, fldHint, fldSelectLabel, fldSelectRoot, fldSelectTrigger} from "@/styles/checkoutChrome";
import { Select } from "@/components/ui/select/Select";
import type { AddressFields } from "../../utils/addressSnapshot";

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
  countryCode: string;
  regionSet: CountryRegionSet | null;
};

export function CheckoutBilling({
  billingSame,
  onBillingSame,
  billing,
  bind,
  onRegion,
  onAddress1,
  onPlace,
  countryCode,
  regionSet,
}: CheckoutBillingProps) {
  const t = useShopCopy();
  const region = regionSet ? regionSetLabels(regionSet, t) : null;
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
          <div className={cboxGrid} id="billing-fields">
            <label className={fldFull}>
              <span>{t("checkout.form.billingName")}</span>
              <input type="text" name="billName" required autoComplete="billing name" {...bind("fullName")} />
            </label>
            <label className={fldFull}>
              <span>{t("checkout.form.billingAddress1")}</span>
              <PlacesAddressInput
                name="billAddr1"
                required
                minLength={3}
                placeholder={t("address.streetPlaceholder")}
                value={billing.address1}
                countryCode={countryCode}
                onChange={onAddress1}
                onResolved={onPlace}
              />
            </label>
            <label className={fldFull}>
              <span>
                {t("checkout.form.billingAddress2")} <span className={fldHint}>{t("checkout.form.optional")}</span>
              </span>
              <input type="text" name="billAddr2" autoComplete="billing address-line2" {...bind("address2")} />
            </label>
            <label className={fld}>
              <span>{t("address.city")}</span>
              <input type="text" name="billCity" required autoComplete="billing address-level2" {...bind("city")} />
            </label>
            {regionSet ? (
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
              />
            ) : (
              <label className={fld}>
                <span>
                  {t("address.kind.region")} <span className={fldHint}>{t("checkout.form.optional")}</span>
                </span>
                <input type="text" name="billEmirate" autoComplete="billing address-level1" {...bind("emirate")} />
              </label>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
