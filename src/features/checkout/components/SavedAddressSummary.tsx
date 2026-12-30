"use client";

import { regionLabel } from "@/features/account/utils/addressDisplay";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { AddressFields } from "../utils/addressSnapshot";

/**
 * The chosen saved address, as the box will be addressed (name, street, city and region, phone),
 * shown in place of the address fields, which would only repeat it (D146). Every checkout, both
 * brands: it reads the brand tokens; a brand may add its own card classes.
 * Each line stands in its own direction (`bdi`): on an Arabic page "7 Garden Lane, Flat 3" must not
 * read "Garden Lane, Flat 3 7".
 */
export function SavedAddressSummary({
  address,
  countryCode,
  className = "",
}: {
  address: AddressFields;
  countryCode: string;
  className?: string;
}) {
  const t = useShopCopy();
  const region = address.emirate ? regionLabel(countryCode, address.emirate, t) : "";
  return (
    <div
      className={`col-span-full rounded-lg px-3.5 py-3 text-body-sm leading-[1.6] text-brand-ink shadow-[inset_0_0_0_0.5px_var(--brand-line)] ${className}`}
      data-saved-address=""
    >
      <p className="m-0 font-semibold"><bdi>{address.fullName}</bdi></p>
      {address.company ? <p className="m-0"><bdi>{address.company}</bdi></p> : null}
      <p className="m-0"><bdi>{[address.address1, address.address2].filter(Boolean).join(", ")}</bdi></p>
      {/* "Dubai, Dubai": a city named like its emirate is said once. */}
      <p className="m-0">
        <bdi>{[address.city, region !== address.city ? region : "", address.postalCode].filter(Boolean).join(", ")}</bdi>
      </p>
      {address.phone ? <p className="m-0"><bdi dir="ltr">{address.phone}</bdi></p> : null}
    </div>
  );
}
