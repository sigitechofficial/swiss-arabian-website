import { intlLocale } from "@/lib/i18n/locales";
import type { MessageKey, Translator } from "@/lib/i18n/messages";
import type { CountryRegionSet } from "./addressRegions";

/**
 * Address wording in the page's language. Saved values stay as the API keeps
 * them (English region names, ISO country codes); only what is shown changes.
 * A country's name comes from `Intl` in any page language; the saved name, else
 * the code, when the runtime has none.
 */
export function countryLabel(code: string | null | undefined, locale: string, saved?: string | null): string {
  const fallback = saved || code || "";
  if (!code) return fallback;
  try {
    return new Intl.DisplayNames([intlLocale(locale)], { type: "region" }).of(code.toUpperCase()) ?? fallback;
  } catch {
    return fallback;
  }
}

/** What the country calls its regions (the backend's kind), worded in the page's language. */
const REGION_KIND: Record<string, { label: MessageKey; placeholder: MessageKey }> = {
  EMIRATE: { label: "address.kind.emirate", placeholder: "address.kind.emirateSelect" },
  REGION: { label: "address.kind.region", placeholder: "address.kind.regionSelect" },
  MUNICIPALITY: { label: "address.kind.municipality", placeholder: "address.kind.municipalitySelect" },
  GOVERNORATE: { label: "address.kind.governorate", placeholder: "address.kind.governorateSelect" },
  STATE: { label: "address.kind.state", placeholder: "address.kind.stateSelect" },
};

export function regionSetLabels(set: CountryRegionSet, t: Translator): { label: string; placeholder: string } {
  const kind = REGION_KIND[set.kind.toUpperCase()] ?? REGION_KIND.REGION;
  return { label: t(kind.label), placeholder: t(kind.placeholder) };
}

/** A region's name (`address.region.<country>.<English name>`), or the saved name. */
export function regionLabel(countryCode: string, region: string, t: Translator): string {
  const key = `address.region.${countryCode}.${region}` as MessageKey;
  const text = t(key);
  return text === key ? region : text;
}
