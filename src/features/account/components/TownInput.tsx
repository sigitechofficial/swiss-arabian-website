"use client";

import { useState, type ChangeEvent, type ComponentProps } from "react";
import { useGooglePlacesEnabled } from "@/lib/google/GooglePlacesProvider";
import { SuggestInput, type Suggestion } from "@/lib/google/SuggestInput";
import { usePlaceSuggestions } from "@/lib/google/usePlaceSuggestions";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { regionLabel } from "../utils/addressDisplay";
import {
  googleTownName,
  placesOfRegion,
  suggestedTowns,
  townFromGoogle,
  type CountryRegionSet,
  type TownChoice,
} from "../utils/addressRegions";
import { placeNameFor } from "../utils/placeNames";
import { PlaceInput } from "./AddressPartInput";

/** Countries where Google's towns were checked against our regions: it finds the town, not the street. */
const GOOGLE_TOWN_COUNTRIES: ReadonlySet<string> = new Set(["SA"]);
/** While typing, so Google's towns stay in view under ours. */
const MOST_OWN_TOWNS = 6;

type TownInputProps = Omit<ComponentProps<"input">, "value" | "onChange"> & {
  regionSet: CountryRegionSet | null;
  /** The region chosen so far. */
  region?: string | null;
  countryCode: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  /** A suggested town was chosen: it also says its region. */
  onTown?: (town: TownChoice) => void;
};

function GoogleTownInput({
  regionSet,
  region,
  countryCode,
  value,
  onChange,
  onTown,
  ...rest
}: TownInputProps & { regionSet: CountryRegionSet; onTown: (town: TownChoice) => void }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const [open, setOpen] = useState(false);
  const { suggestions: found, search, clear, resolve } = usePlaceSuggestions(countryCode.toLowerCase(), "town");

  const matching = open ? suggestedTowns(regionSet, region, value) : [];
  const own = value.trim() ? matching.slice(0, MOST_OWN_TOWNS) : matching;
  const suggestions: Suggestion[] = own
    // The field already holds it: nothing left to choose.
    .filter((town) => !(town.city === value && town.region === region))
    .map((town) => ({
      id: `${town.region}|${town.city}`,
      text: placeNameFor(countryCode, town.city, locale) ?? town.city,
      hint: regionLabel(countryCode, town.region, t),
      google: false,
      choose: () => {
        setOpen(false);
        clear();
        onTown(town);
      },
    }));
  for (const prediction of open ? found : []) {
    const name = googleTownName(prediction.mainText?.text ?? prediction.text.text);
    // Once in the list: a city of ours in our own spelling, or a town and the district around it.
    const known = townFromGoogle(regionSet, { name, city: "", province: "" });
    if (own.some((town) => town.city === known.city) || suggestions.some((shown) => shown.text === name)) continue;
    suggestions.push({
      id: prediction.placeId,
      text: name,
      google: true,
      choose: () => {
        setOpen(false);
        void resolve(prediction).then((place) => {
          if (place) onTown(townFromGoogle(regionSet, { name, city: place.city, province: place.province }));
        });
      },
    });
  }

  return (
    <SuggestInput
      {...rest}
      value={value}
      suggestions={suggestions}
      onClick={() => setOpen(true)}
      onKeyDown={(event) => {
        if (event.key !== "ArrowDown" || open) return;
        event.preventDefault();
        setOpen(true);
      }}
      onChange={(event) => {
        setOpen(true);
        onChange(event);
        search(event.target.value);
      }}
      onClose={() => {
        setOpen(false);
        clear();
      }}
    />
  );
}

/**
 * The City field of a country's own address form: our own cities first (admin Settings → Address
 * regions), then the towns Google knows; choosing one also sets the region, and any other can be
 * typed. Without Google it suggests our own list alone.
 */
export function TownInput(props: TownInputProps) {
  const google = useGooglePlacesEnabled();
  const { regionSet, region, onTown, ...input } = props;
  if (google && regionSet && onTown && GOOGLE_TOWN_COUNTRIES.has(input.countryCode)) {
    return <GoogleTownInput {...input} regionSet={regionSet} region={region} onTown={onTown} />;
  }
  return <PlaceInput {...input} places={placesOfRegion(regionSet, region)} />;
}
