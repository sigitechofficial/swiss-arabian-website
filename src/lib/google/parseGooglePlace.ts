export type ParsedStreetAddress = {
  address1: string;
  address2: string;
  city: string;
  province: string;
  countryCode: string;
  postalCode: string;
};

/** The parts of an address as Places API (New) returns them (`Place.addressComponents`). */
export type PlaceAddressComponent = Pick<
  google.maps.places.AddressComponent,
  "longText" | "shortText" | "types"
>;

function component(
  components: readonly PlaceAddressComponent[],
  type: string,
  short = false,
): string {
  const entry = components.find((item) => item.types.includes(type));
  if (!entry) return "";
  return (short ? entry.shortText : entry.longText)?.trim() || "";
}

/**
 * Map a Google Place into storefront address fields (street vs city vs region).
 * `name` is the place's own name, for an address without a street or a building.
 */
export function parseGooglePlace(
  components: readonly PlaceAddressComponent[],
  name = "",
): ParsedStreetAddress {
  const streetNumber = component(components, "street_number");
  const route = component(components, "route");
  const premise = component(components, "premise");
  const subpremise = component(components, "subpremise");
  const street = [streetNumber, route].filter(Boolean).join(" ");

  return {
    address1: street || premise || name.trim(),
    address2: subpremise,
    city:
      component(components, "locality") ||
      component(components, "postal_town") ||
      component(components, "sublocality_level_1") ||
      component(components, "administrative_area_level_2"),
    province:
      component(components, "administrative_area_level_1") ||
      component(components, "administrative_area_level_2") ||
      component(components, "locality"),
    countryCode: component(components, "country", true).toUpperCase(),
    postalCode: component(components, "postal_code"),
  };
}
