/**
 * Address regions (emirates, regions, municipalities, governorates) as the backend serves them per
 * country (`/storefront/address-regions/:countryCode`, edited in the admin under Settings → Address
 * regions). Nothing here lists regions: these helpers only read and match the list the API sends.
 * Saved values stay the English names addresses keep; `regionLabel` words them per language.
 */

/** A country's regions as the API sends them. */
export type ApiAddressRegionSet = {
  countryCode: string;
  /** EMIRATE | REGION | MUNICIPALITY | GOVERNORATE (worded by `regionSetLabels`). */
  kind: string;
  regions: Array<{ name: string; aliases?: string[] }>;
};

export type CountryRegionSet = {
  countryCode: string;
  kind: string;
  /** English names in display order (what addresses store). */
  regions: readonly string[];
  /** Folded other spelling → region name ("ad dawhah" → "Doha"). */
  aliases: Readonly<Record<string, string>>;
};

/** ISO 3166-1 alpha-2, upper-case; "" when it is not one (a market code is never read as a country). */
export function normalizeCountryCode(code?: string | null): string {
  const raw = code?.trim().toUpperCase() || "";
  return /^[A-Z]{2}$/.test(raw) ? raw : "";
}

/** Case- and accent-free form names and aliases are compared in (the backend folds the same way). */
export function foldRegionName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function toRegionSet(api: ApiAddressRegionSet | null | undefined): CountryRegionSet | null {
  const countryCode = normalizeCountryCode(api?.countryCode);
  if (!api || !countryCode) return null;
  const regions: string[] = [];
  const aliases: Record<string, string> = {};
  for (const row of api.regions ?? []) {
    const name = row?.name?.trim();
    if (!name || regions.includes(name)) continue;
    regions.push(name);
    for (const alias of row.aliases ?? []) {
      const folded = foldRegionName(alias);
      if (folded && !(folded in aliases)) aliases[folded] = name;
    }
  }
  return regions.length ? { countryCode, kind: api.kind, regions, aliases } : null;
}

/** The set when it is the given country's, else null (a Google result for another country). */
export function regionSetFor(set: CountryRegionSet | null, countryCode?: string | null): CountryRegionSet | null {
  return set && set.countryCode === normalizeCountryCode(countryCode) ? set : null;
}

/**
 * The region of `set` the first usable value names (a map result's province or city, or a saved
 * value), by alias, exact or partial name. Without a set, the first value as given (free text).
 */
export function matchCountryRegion(
  set: CountryRegionSet | null,
  ...values: Array<string | null | undefined>
): string {
  for (const value of values) {
    if (!value?.trim()) continue;
    if (!set) return value.trim();
    const needle = foldRegionName(value)
      .replace(/^emirate of /, "")
      .replace(/ emirate$/, "")
      .replace(/ municipality$/, "")
      .replace(/ governorate$/, "");
    const aliased = set.aliases[needle];
    if (aliased && set.regions.includes(aliased)) return aliased;
    const exact = set.regions.find((region) => foldRegionName(region) === needle);
    if (exact) return exact;
    const partial = set.regions.find((region) => {
      const folded = foldRegionName(region);
      return needle.includes(folded) || folded.includes(needle);
    });
    if (partial) return partial;
  }
  return "";
}

/** The set's regions, with a saved value that is not in it first (so it is never lost). */
export function regionChoices(set: CountryRegionSet | null, selected?: string | null): string[] {
  const regions = [...(set?.regions ?? [])];
  const extra = selected?.trim();
  if (extra && !regions.some((region) => region === extra)) regions.unshift(extra);
  return regions;
}
