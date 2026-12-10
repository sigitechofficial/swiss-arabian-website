"use client";

import { useQuery } from "@tanstack/react-query";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { fetchSupportContact, type SupportContact } from "../api/supportContact.service";

/** The selected market's customer-care channels (UAE-G832); null while unknown or when none are set. */
export function useSupportContact(): SupportContact | null {
  const zoneCode = useSelectedCatalogMarket()?.zoneCode?.trim() ?? "";
  const locale = useShopLocale();
  const query = useQuery({
    queryKey: ["support-contact", zoneCode, locale],
    queryFn: () => fetchSupportContact(zoneCode, locale),
    enabled: Boolean(zoneCode),
    staleTime: 5 * 60_000,
  });
  return query.data ?? null;
}
