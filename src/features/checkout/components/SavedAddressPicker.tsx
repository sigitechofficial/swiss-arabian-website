"use client";

import { Select } from "@/components/ui/select/Select";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { NEW_ADDRESS_CHOICE, savedAddressChoiceLabel } from "../utils/checkoutPrefill";

type Choice = Parameters<typeof savedAddressChoiceLabel>[0] & { id: string };

/**
 * Choose one of the shopper's saved addresses for delivery, or a new one (D146). Every checkout
 * uses it (bag checkout on both brands, subscription checkout); it draws with the brand tokens
 * (the shared Select), and each brand passes its field classes. Nothing shows without a saved
 * address for this checkout's country.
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
  if (!choices.length) return null;
  return (
    <Select
      label={t("checkout.savedAddress.label")}
      value={value ?? NEW_ADDRESS_CHOICE}
      options={[
        ...choices.map((address) => ({ value: address.id, label: savedAddressChoiceLabel(address) })),
        { value: NEW_ADDRESS_CHOICE, label: t("checkout.savedAddress.new") },
      ]}
      onChange={onChoose}
      className={className}
      labelClassName={labelClassName}
      triggerClassName={triggerClassName}
    />
  );
}
