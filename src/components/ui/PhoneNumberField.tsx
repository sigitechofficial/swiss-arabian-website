"use client";

import { phoneCc, phoneNum } from "@/styles/checkoutChrome";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { PhoneCountryPicker } from "./phone/PhoneCountryPicker";
import { toE164, usePhoneNumberField } from "./phone/usePhoneNumberField";

/** Kept for callers that import it from here. */
export { toE164 };

/** Each surface keeps its own field styling; the behaviour is identical. */
type PhoneVariant = "auth" | "account" | "checkout";

const VARIANTS: Record<PhoneVariant, { trigger: string; input: string; wrapInput: boolean }> = {
  auth: {
    trigger:
      "flex h-[40px] cursor-pointer items-center gap-2 rounded-[10px] border border-sa-input bg-surface px-3 text-sm text-sa-primary outline-none sm:text-caption",
    input:
      "block w-full appearance-none border-0 bg-transparent px-4 py-2.5 text-sm font-normal text-sa-primary shadow-none outline-none ring-0 placeholder:text-sa-muted focus:outline-none focus:ring-0 focus-visible:outline-none sm:text-caption",
    wrapInput: true,
  },
  account: {
    trigger:
      "flex h-11 cursor-pointer items-center gap-2 rounded-md border border-sa-input bg-white px-3 text-body-sm text-sa-primary outline-none",
    input:
      "h-11 w-full min-w-0 rounded-md border border-sa-input bg-white px-3.5 text-body-sm text-sa-primary outline-none placeholder:text-sa-muted focus:outline-none focus-visible:outline-none",
    wrapInput: false,
  },
  checkout: {
    trigger: phoneCc,
    input: phoneNum,
    wrapInput: false,
  },
};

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
  variant?: PhoneVariant;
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
  variant = "auth",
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
  const styles = VARIANTS[variant];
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
      className={styles.input}
      placeholder={phone.example}
      aria-label={renderLabel ? undefined : fieldLabel}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      value={national}
      onBlur={onBlur}
      onChange={(event) => phone.type(event.target.value)}
    />
  );

  return (
    <div className="flex w-full flex-col gap-1.5">
      {renderLabel ? (
        <label htmlFor={id} className="text-caption font-normal leading-normal text-sa-secondary">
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
          triggerClassName={styles.trigger}
        />

        {styles.wrapInput ? (
          <div
            className={`min-w-0 flex-1 rounded-[10px] border bg-surface ${
              error ? "border-[var(--sa-action-danger)]" : "border-sa-input"
            }`}
          >
            {numberInput}
          </div>
        ) : (
          numberInput
        )}
      </div>

      {error ? (
        <p id={`${id}-error`} className="text-caption leading-normal text-[var(--sa-action-danger)]">{error}</p>
      ) : hint ? (
        <p className="text-caption leading-normal text-sa-secondary">{hint}</p>
      ) : null}
    </div>
  );
}
