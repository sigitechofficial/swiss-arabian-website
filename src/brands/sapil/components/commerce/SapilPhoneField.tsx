"use client";

import type { ReactNode } from "react";
import { PhoneCountryPicker } from "@/components/ui/phone/PhoneCountryPicker";
import { exampleForNumber, isValidMobile, usePhoneNumberField } from "@/components/ui/phone/usePhoneNumberField";
import { FieldFrame, cx, fieldControlClass } from "../../ui";

export { exampleForNumber, isValidMobile };

/**
 * v9 `.phone` field with a country picker (flag + dial code, the Gulf markets
 * first, search), the national number typed after it. Starts on the market's
 * country; reports E.164 ("+971501234567"). Same behaviour as Swiss Arabian
 * (shared usePhoneNumberField).
 */
export function SapilPhoneField({
  id,
  label,
  value,
  onChange,
  error,
  wide,
  name,
  autoComplete = "tel-national",
}: {
  id: string;
  label: ReactNode;
  value: string;
  onChange: (e164: string) => void;
  error?: ReactNode;
  wide?: boolean;
  name?: string;
  autoComplete?: string;
}) {
  const { inputRef, ...phone } = usePhoneNumberField({ value, onChange });
  const errorId = `${id}-err`;
  return (
    <FieldFrame id={id} errorId={errorId} label={label} error={error} wide={wide}>
      <div className="flex gap-[8px]" dir="ltr">
        <PhoneCountryPicker
          country={phone.country}
          countryLabel={phone.countryLabel}
          dial={phone.dial}
          countries={phone.countries}
          onPick={phone.pick}
          triggerClassName={cx(fieldControlClass(Boolean(error)), "!w-auto inline-flex items-center gap-[8px] px-[12px] cursor-pointer font-[600]")}
        />
        <input
          ref={inputRef}
          id={id}
          name={name}
          type="tel"
          inputMode="tel"
          autoComplete={autoComplete}
          placeholder={phone.example}
          value={phone.national}
          maxLength={phone.maxNationalDigits}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => phone.type(event.target.value)}
          className={cx(fieldControlClass(Boolean(error)), "min-w-0 flex-1")}
        />
      </div>
    </FieldFrame>
  );
}
