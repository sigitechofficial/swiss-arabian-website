/**
 * Address regions (emirates, regions, municipalities, governorates) as the backend serves them per
 * country (`/storefront/address-regions/:countryCode`, edited in the admin under Settings → Address
 * regions). Nothing here lists regions: these helpers only read and match the list the API sends.
 * Saved values stay the English names addresses keep; `regionLabel` words them per language.
 */

import { placeNameFor } from "./placeNames";

/** A country's regions as the API sends them. */
export type ApiAddressRegionSet = {
  countryCode: string;
  /** EMIRATE | REGION | MUNICIPALITY | GOVERNORATE | STATE (worded by `regionSetLabels`). */
  kind: string;
  regions: Array<{ name: string; aliases?: string[]; areas?: string[] }>;
  /** The country's address format (UAE-G827); null or absent: the classic form. */
  format?: { fields?: Array<{ key?: string; required?: boolean }> } | null;
};

/** Parts an address format may ask for (the backend's ADDRESS_FORMAT_FIELDS). */
export const ADDRESS_PART_KEYS = [
  "area",
  "district",
  "zone",
  "block",
  "street",
  "avenue",
  "building",
  "additionalNumber",
  "floor",
  "flat",
  "shortAddress",
  "address1",
  "address2",
  "city",
  "postalCode",
] as const;
export type AddressPartKey = (typeof ADDRESS_PART_KEYS)[number];
export type AddressFormatField = { key: AddressPartKey; required: boolean };

export type CountryRegionSet = {
  countryCode: string;
  kind: string;
  /** English names in display order (what addresses store). */
  regions: readonly string[];
  /** Folded other spelling → region name ("ad dawhah" → "Doha"). */
  aliases: Readonly<Record<string, string>>;
  /** Each region's second-level areas (Kuwait's areas per governorate), by region name. */
  areas?: Readonly<Record<string, readonly string[]>>;
  /** The fields the country's address form asks, in order (UAE-G827); null: the classic form. */
  format?: readonly AddressFormatField[] | null;
};

/** The parts that make the first and second address lines (the backend's addressLinesFromParts). */
const LINE1: AddressPartKey[] = ["zone", "district", "block", "street", "avenue", "address1"];
const LINE2: AddressPartKey[] = ["building", "additionalNumber", "floor", "flat", "shortAddress", "address2"];
/** Labels written into the stored lines: data for couriers and D365, like the backend writes them. */
const PART_LABELS: Partial<Record<AddressPartKey, string>> = {
  zone: "Zone",
  district: "District",
  block: "Block",
  street: "Street",
  avenue: "Avenue",
  building: "Building",
  additionalNumber: "Additional number",
  floor: "Floor",
  flat: "Flat",
  shortAddress: "Short address",
};

/**
 * A format's parts as the stored address lines: "Block 3, Street 12" / "Building 7, Floor 2,
 * Flat 5", the area as the city. A street with a name keeps it alone ("King Fahd Road"); only a
 * number needs the word before it. Same rule as the backend (address-regions.core.ts).
 */
export function addressLinesFromParts(parts: Partial<Record<AddressPartKey, string>>): {
  address1: string;
  address2: string;
  city: string;
} {
  const join = (keys: AddressPartKey[]) =>
    keys
      .map((key) => {
        const value = parts[key]?.trim();
        if (!value) return "";
        const label = key === "street" && !/^\d/.test(value) ? null : PART_LABELS[key];
        return label ? `${label} ${value}` : value;
      })
      .filter(Boolean)
      .join(", ");
  return { address1: join(LINE1), address2: join(LINE2), city: (parts.area ?? parts.city ?? "").trim() };
}

/** Parts a form keeps in the address's own fields, so they are never read out of its lines. */
const OWN_FIELDS: ReadonlySet<AddressPartKey> = new Set(["address1", "address2", "city", "postalCode"]);

/** A format's parts that the form asks for one by one (not the lines, city or postcode themselves). */
export function isJoinedPart(key: AddressPartKey): boolean {
  return !OWN_FIELDS.has(key);
}

/**
 * The parts a saved address was joined from, to edit it field by field again; null when its lines do
 * not read back exactly (another form, or a courier's text), so nothing of it can be lost. A line
 * without labels is the street.
 */
export function partsFromAddress(
  format: readonly AddressFormatField[] | null | undefined,
  address: { address1?: string | null; address2?: string | null; city?: string | null },
): Partial<Record<AddressPartKey, string>> | null {
  if (!format) return null;
  const line1 = address.address1?.trim() ?? "";
  const line2 = address.address2?.trim() ?? "";
  const parts: Partial<Record<AddressPartKey, string>> = {};
  const read = (line: string, keys: AddressPartKey[]): string[] =>
    line.split(", ").filter((piece) => {
      const key = keys.find((k) => PART_LABELS[k] && !parts[k] && piece.startsWith(`${PART_LABELS[k]} `));
      if (key) parts[key] = piece.slice(PART_LABELS[key]!.length + 1);
      return !key && piece;
    });
  const street = read(line1, LINE1);
  if (street.length) {
    if (parts.street) return null;
    parts.street = street.join(", ");
  }
  if (read(line2, LINE2).length) return null;
  const asked = new Set(format.map((field) => field.key));
  if (Object.keys(parts).some((key) => !asked.has(key as AddressPartKey))) return null;
  const again = addressLinesFromParts(parts);
  if (again.address1 !== line1 || again.address2 !== line2) return null;
  if (asked.has("area") && address.city?.trim()) parts.area = address.city.trim();
  return parts;
}

/** Cities or areas to suggest: the chosen region's, else every region's (none without a list). */
export function placesOfRegion(set: CountryRegionSet | null, region?: string | null): readonly string[] {
  if (!set?.areas) return [];
  if (region) return set.areas[region] ?? [];
  return [...new Set(set.regions.flatMap((name) => set.areas?.[name] ?? []))];
}

/** A town for the form's City field, and the region it is in: undefined when that is not known. */
export type TownChoice = { city: string; region?: string };

/** Names of one place in one form, however they are spaced or hyphenated ("Al-Kharj", "AlUla"). */
const compactName = (value: string) => foldRegionName(value).replace(/ /g, "");

/** Every city of the list with its region, the chosen region's first. */
function townsOfSet(set: CountryRegionSet, region?: string | null): Array<Required<TownChoice>> {
  const regions = [...set.regions].sort((a, b) => Number(b === region) - Number(a === region));
  return regions.flatMap((name) => (set.areas?.[name] ?? []).map((city) => ({ city, region: name })));
}

/**
 * The list's cities for what is typed, in English or Arabic, in any region (names that start with it
 * first); for an empty field the chosen region's, else every one.
 */
export function suggestedTowns(
  set: CountryRegionSet,
  region: string | null | undefined,
  typed: string,
): Array<Required<TownChoice>> {
  const towns = townsOfSet(set, region);
  const needle = compactName(typed);
  if (!needle) return region ? towns.filter((town) => town.region === region) : towns;
  const at = (town: TownChoice) =>
    Math.min(
      ...[town.city, placeNameFor(set.countryCode, town.city, "ar") ?? ""]
        .map((name) => compactName(name).indexOf(needle))
        .map((index) => (index < 0 ? Infinity : index)),
    );
  return towns
    .filter((town) => at(town) < Infinity)
    .sort((a, b) => Number(at(a) > 0) - Number(at(b) > 0));
}

/** Google's name of a town, when it found the district around it ("Riyadh Principality"). */
export function googleTownName(name: string): string {
  return name.replace(/ (principality|governorate)$/i, "").trim();
}

/**
 * A town Google found, as the form keeps it: a city of our list in our own spelling, else Google's
 * English name. A region the list does not know is "", so the shopper is asked for it.
 */
export function townFromGoogle(
  set: CountryRegionSet,
  found: { name: string; city: string; province: string },
): TownChoice {
  const region = found.province ? matchCountryRegion(set, found.province) : undefined;
  const name = googleTownName(found.name);
  const city = googleTownName(found.city);
  const names = [name, city].map(compactName).filter(Boolean);
  const own = townsOfSet(set, region).find(
    (town) =>
      (!region || town.region === region) &&
      [town.city, placeNameFor(set.countryCode, town.city, "ar") ?? ""].some((own) => names.includes(compactName(own))),
  );
  if (own) return own;
  const latin = /^[^\p{L}]*\p{Script=Latin}/u.test(name);
  return { city: latin ? name : city || name, region };
}

function readFormat(raw: ApiAddressRegionSet["format"]): AddressFormatField[] | null {
  const fields: AddressFormatField[] = [];
  for (const row of raw?.fields ?? []) {
    const key = row?.key as AddressPartKey;
    if (!(ADDRESS_PART_KEYS as readonly string[]).includes(key) || fields.some((f) => f.key === key)) continue;
    fields.push({ key, required: row?.required === true });
  }
  return fields.length ? fields : null;
}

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
  const areas: Record<string, string[]> = {};
  for (const row of api.regions ?? []) {
    const name = row?.name?.trim();
    if (!name || regions.includes(name)) continue;
    regions.push(name);
    for (const alias of row.aliases ?? []) {
      const folded = foldRegionName(alias);
      if (folded && !(folded in aliases)) aliases[folded] = name;
    }
    const own = (row.areas ?? []).map((area) => area?.trim()).filter((area): area is string => Boolean(area));
    if (own.length) areas[name] = own;
  }
  return regions.length
    ? { countryCode, kind: api.kind, regions, aliases, areas, format: readFormat(api.format) }
    : null;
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
