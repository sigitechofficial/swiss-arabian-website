"use client";

import type { CountryCode } from "libphonenumber-js";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { Combobox } from "../select/Combobox";
import { CountryFlag } from "./CountryFlag";

/**
 * The phone field's country code (U114): the site's dropdown with search, so it looks and works as
 * every other dropdown (keyboard, screen readers, the phone sheet). Search finds a country by name,
 * code or dial code ("971", "+971"). Each brand passes its own trigger look.
 */
export function PhoneCountryPicker({
  country,
  countryLabel,
  dial,
  countries,
  onPick,
  triggerClassName,
}: {
  country: CountryCode;
  countryLabel: string;
  dial: string;
  countries: { code: CountryCode; name: string; dial: string }[];
  onPick: (country: CountryCode) => void;
  triggerClassName: string;
}) {
  const t = useShopCopy();
  return (
    <Combobox
      label={t("phone.codeAria")}
      labelHidden
      value={country}
      options={countries.map((c) => ({
        value: c.code,
        label: c.name,
        keywords: [c.code, c.dial, `+${c.dial}`],
        leading: <CountryFlag country={c.code} />,
        trailing: <span dir="ltr">+{c.dial}</span>,
      }))}
      onChange={(code) => onPick(code as CountryCode)}
      searchPlaceholder={t("phone.search")}
      noMatch={t("phone.noMatch")}
      triggerClassName={triggerClassName}
      triggerAriaLabel={t("phone.countryAria", { country: countryLabel, dial })}
      renderTrigger={() => (
        <span className="flex items-center gap-2">
          <CountryFlag country={country} />
          <span dir="ltr">+{dial}</span>
        </span>
      )}
      className="shrink-0"
      panelClassName="w-[290px]"
    />
  );
}
