"use client";

import { AddressPartInput } from "@/features/account/components/AddressPartInput";
import type { AddressFormatField } from "@/features/account/utils/addressRegions";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { fld, fldHint } from "@/styles/checkoutChrome";
import { FieldErrorText, useFieldError } from "./FieldErrors";

/** One part of a country's address format (UAE-G827) in the delivery ("del") or bill-to ("bill") address. */
export function AddressPartField({
  prefix,
  field,
  value,
  countryCode,
  places,
  className = "",
  onChange,
}: {
  prefix: "del" | "bill";
  field: AddressFormatField;
  value: string;
  countryCode: string;
  /** Suggested for the area. */
  places: readonly string[];
  /** Its share of the row. */
  className?: string;
  onChange: (value: string) => void;
}) {
  const t = useShopCopy();
  const label = t(`address.part.${field.key}` as Parameters<typeof t>[0]);
  const name = `${prefix}Part-${field.key}`;
  const problem = useFieldError(name);
  const level2 = prefix === "bill" ? "billing address-level2" : "address-level2";
  return (
    <label className={`${fld} ${className}`}>
      <span>
        {label}
        {field.required ? null : (
          <>
            {" "}
            <span className={fldHint}>{t("checkout.form.optional")}</span>
          </>
        )}
      </span>
      <AddressPartInput
        partKey={field.key}
        countryCode={countryCode}
        places={places}
        name={name}
        aria-label={label}
        required={field.required}
        autoComplete={field.key === "area" ? level2 : "off"}
        value={value}
        onChange={onChange}
        {...problem.props}
      />
      <FieldErrorText name={name} />
    </label>
  );
}
