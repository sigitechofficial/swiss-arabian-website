function isoToFlagEmoji(iso: string): string | undefined {
  const code = iso.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return undefined;
  const base = 0x1f1e6;
  return String.fromCodePoint(
    ...[...code].map((char) => base + char.charCodeAt(0) - 65),
  );
}

/** Flags bundled with the site (`public/flags/*.svg`); any other country's comes from flagcdn. Artwork, not market settings. */
const LOCAL_FLAG_ISOS = new Set(["ae", "sa", "kw", "qa", "bh", "om"]);

/**
 * The market's country (ISO 3166 alpha-2) as the backend sends it. A market code (UAE, KWT) is not
 * a country and is never read as one: a market without a valid country shows no flag.
 */
export function isoForMarket(input: {
  zoneCode?: string | null;
  countryCode?: string | null;
}): string | undefined {
  const fromCountry = input.countryCode?.trim().toUpperCase();
  return fromCountry && /^[A-Z]{2}$/.test(fromCountry) ? fromCountry : undefined;
}

export function flagImageSrc(iso: string): string {
  const code = iso.trim().toLowerCase();
  if (LOCAL_FLAG_ISOS.has(code)) return `/flags/${code}.svg`;
  return `https://flagcdn.com/w40/${code}.png`;
}

export function flagForMarket(input: {
  zoneCode?: string | null;
  countryCode?: string | null;
}): string | undefined {
  const iso = isoForMarket(input);
  return iso ? isoToFlagEmoji(iso) : undefined;
}
