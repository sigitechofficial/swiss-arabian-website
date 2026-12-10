/**
 * Whether a market delivers to more countries than its own, and which (UAE-G825, UAE-G908).
 *
 * The countries come from the market's delivery methods (admin Market → Shipping, each method's
 * country list; `/storefront/markets` → `delivery.countryCodes`). A market whose methods reach only
 * its own country, or are not limited to a list, is a one-country market: its address and phone
 * fields use the market's country. A market whose methods list other countries (Global) asks the
 * shopper where the order goes, and never assumes its own nominal country (Global's is US).
 */
export function destinationCountries(
  deliveryCountries: ReadonlyArray<string> | null | undefined,
  marketCountry: string | null | undefined,
): string[] | null {
  const own = marketCountry?.trim().toUpperCase() ?? "";
  const list: string[] = [];
  for (const raw of deliveryCountries ?? []) {
    const code = raw?.trim().toUpperCase();
    if (code && /^[A-Z]{2}$/.test(code) && !list.includes(code)) list.push(code);
  }
  if (list.length === 0) return null;
  if (list.length === 1 && list[0] === own) return null;
  return list;
}

/**
 * The country a multi-country market's fields start on: the visitor's own country when the market
 * delivers there, else none (the shopper chooses). A one-country market: its own country.
 */
export function startingCountry(input: {
  destinations: ReadonlyArray<string> | null;
  marketCountry: string | null | undefined;
  visitorCountry: string | null | undefined;
}): string | null {
  const own = input.marketCountry?.trim().toUpperCase() || null;
  if (!input.destinations) return own;
  const visitor = input.visitorCountry?.trim().toUpperCase() ?? "";
  return input.destinations.includes(visitor) ? visitor : null;
}
