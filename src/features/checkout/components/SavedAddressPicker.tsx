"use client";

import { Select } from "@/components/ui/select/Select";
import { countryLabel } from "@/features/account/utils/addressDisplay";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { NEW_ADDRESS_CHOICE, savedAddressChoiceLabel } from "../utils/checkoutPrefill";

type Choice = Parameters<typeof savedAddressChoiceLabel>[0] & { id: string; countryCode?: string | null };

/**
 * Choose one of the shopper's saved addresses for delivery, or a new one (D146). Every checkout
 * uses it (bag checkout on both brands, subscription checkout); it draws with the brand tokens
 * (the shared Select), and each brand passes its field classes. Nothing shows without a saved
 * address this checkout can deliver to; the country is named when the addresses are in several.
 */
export function SavedAddressPicker({
  choices,
  value,
  onChoose,
  className,
  labelClassName,
  triggerClassName,
}: {
  choices: Choice[];
  value: string | null;
  onChoose: (id: string) => void;
  className?: string;
  labelClassName?: string;
  triggerClassName?: string;
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  if (!choices.length) return null;
  const severalCountries = new Set(choices.map((one) => one.countryCode)).size > 1;
  return (
    <Select
      label={t("checkout.savedAddress.label")}
      value={value ?? NEW_ADDRESS_CHOICE}
      options={[
        ...choices.map((address) => ({
          value: address.id,
          dir: "auto" as const,
          label: savedAddressChoiceLabel(
            address,
            severalCountries && address.countryCode ? countryLabel(address.countryCode, locale) : null,
          ),
        })),
        { value: NEW_ADDRESS_CHOICE, label: t("checkout.savedAddress.new") },
      ]}
      onChange={onChoose}
      className={className}
      labelClassName={labelClassName}
      triggerClassName={triggerClassName}
    />
  );
}
