"use client";

import { fieldPhoneCountry, fieldPhoneNumber } from "@/styles/formField";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { PhoneCountryPicker } from "./phone/PhoneCountryPicker";
import { toE164, usePhoneNumberField } from "./phone/usePhoneNumberField";

/** Kept for callers that import it from here. */
export { toE164 };

/**
 * Every surface's phone field looks like the site's other fields (QA-74): sign-in, register and
 * account had a white, round, beige-edged box of their own.
 */

type PhoneNumberFieldProps = {
  id?: string;
  /** The field's name. Shown above it, or (renderLabel off) still read out on the number box. */
  label?: string;
  /**
   * Off when the surrounding form shows its own label text. That text must not be a wrapping
   * `<label>`: a label names its first control, which here is the country button, so the number
   * box would have no name (U109). Pass `label` instead; it names the number box.
   */
  renderLabel?: boolean;
  hint?: string;
  error?: string;
  /** Instead of `error`: the id of a message the form draws itself, outside this field. */
  errorId?: string;
  /** Id of a help text the surrounding form shows, read out with the number box. */
  describedBy?: string;
  required?: boolean;
  name?: string;
  /** Full number in E.164 (`+971501234567`), or "" while empty. */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  autoComplete?: string;
  /** The country an empty field starts on, over the market's (checkout: the delivery country). */
  defaultCountry?: string | null;
};

/**
 * Country picker + national number, side by side. The parent always receives
 * one E.164 string; `libphonenumber-js` supplies dial codes and validation.
 * The country code is the site's dropdown with search (flags, dial codes; native options can only
 * hold text).
 */
export function PhoneNumberField({
  id = "phone",
  label,
  renderLabel = true,
  hint,
  error,
  errorId = error ? `${id}-error` : undefined,
  describedBy,
  required,
  name,
  value,
  onChange,
  onBlur,
  autoComplete = "tel",
  defaultCountry,
}: PhoneNumberFieldProps) {
  const t = useShopCopy();
  const fieldLabel = label ?? t("phone.label");
  const phone = usePhoneNumberField({ value, onChange, defaultCountry });
  const { inputRef, national } = phone;

  const numberInput = (
    <input
      ref={inputRef}
      id={id}
      name={name}
      type="tel"
      inputMode="tel"
      required={required}
      autoComplete={autoComplete}
      className={fieldPhoneNumber}
      placeholder={phone.example}
      aria-label={renderLabel ? undefined : fieldLabel}
      aria-invalid={errorId ? true : undefined}
      aria-describedby={[describedBy, errorId].filter(Boolean).join(" ") || undefined}
      value={national}
      onBlur={onBlur}
      onChange={(event) => phone.type(event.target.value)}
    />
  );

  return (
    <div className="flex w-full flex-col gap-1.5">
      {renderLabel ? (
        <label htmlFor={id} className="field-label">
          {fieldLabel}
        </label>
      ) : null}

      {/* A phone number reads "+code number" in every language, so the row keeps that order on
          right-to-left pages; the country list itself stays in the page's direction. */}
      <div className="flex w-full items-center gap-2 rtl:flex-row-reverse">
        <PhoneCountryPicker
          country={phone.country}
          countryLabel={phone.countryLabel}
          dial={phone.dial}
          countries={phone.countries}
          onPick={phone.pick}
          triggerClassName={fieldPhoneCountry}
        />

        {numberInput}
      </div>

      {error ? (
        <p id={errorId} className="text-caption leading-normal text-[var(--sa-action-danger)]">{error}</p>
      ) : hint ? (
        <p className="text-caption leading-normal text-sa-secondary">{hint}</p>
      ) : null}
    </div>
  );
}
