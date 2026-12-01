"use client";

import { apiGet } from "@/lib/api/apiClient";
import { useApiQuery } from "@/lib/api/queryHooks";
import {
  normalizeCountryCode,
  toRegionSet,
  type ApiAddressRegionSet,
  type CountryRegionSet,
} from "../utils/addressRegions";

/** A country's address regions from the backend (`null` when it has none: the form takes text). */
export async function fetchAddressRegions(countryCode: string): Promise<CountryRegionSet | null> {
  const api = await apiGet<ApiAddressRegionSet | null>(
    `/storefront/address-regions/${encodeURIComponent(countryCode)}`,
    { skipAuth: true },
  );
  return toRegionSet(api);
}

/** The regions of `countryCode` (cached: reference data changes rarely); null while unknown or none. */
export function useRegionSet(countryCode?: string | null): CountryRegionSet | null {
  const code = normalizeCountryCode(countryCode);
  const query = useApiQuery(["address-regions", code], () => fetchAddressRegions(code), {
    enabled: Boolean(code),
    staleTime: 30 * 60 * 1000,
  });
  return code ? (query.data ?? null) : null;
}
