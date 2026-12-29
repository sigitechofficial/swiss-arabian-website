"use client";

import { useCallback } from "react";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { nameInLanguage } from "@/lib/i18n/nameByLanguage";
import { useSiteIntegrations } from "./SiteIntegrationsProvider";

/** The words a family's code is made of ("white-floral": "White Floral"). */
export function familyWords(code: string): string {
  return code
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * A scent family's name in the page's language, by its code (UAE-G1446): the one name for the card, the menu and the plan's
 * filter, as the brand's list has it. A family that is not on the list shows its code's words.
 */
export function useFamilyName(): (code: string) => string {
  const { fragranceFamilies } = useSiteIntegrations();
  const locale = useShopLocale();
  return useCallback(
    (code: string) => nameInLanguage(fragranceFamilies[code], locale, familyWords(code)),
    [fragranceFamilies, locale],
  );
}
