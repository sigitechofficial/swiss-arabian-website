"use client";

import type { InputHTMLAttributes } from "react";
import { normalizeCountryCode } from "@/features/account/utils/addressRegions";
import { useGooglePlacesEnabled } from "./GooglePlacesProvider";
import type { ParsedStreetAddress } from "./parseGooglePlace";
import { SuggestInput } from "./SuggestInput";
import { usePlaceSuggestions } from "./usePlaceSuggestions";

type PlacesAddressInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value"
> & {
  value: string;
  onChange: (value: string) => void;
  countryCode?: string | null;
  onResolved?: (parsed: ParsedStreetAddress) => void;
};

function PlainAddressInput({
  value,
  onChange,
  countryCode: _countryCode,
  onResolved: _onResolved,
  ...rest
}: PlacesAddressInputProps) {
  return (
    <input
      // The browser can fill it from the shopper's saved address (C90). The Google version keeps
      // autofill off: its own suggestion list would sit under the browser's.
      autoComplete="address-line1"
      {...rest}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function GoogleAddressInput({
  value,
  onChange,
  countryCode,
  onResolved,
  ...rest
}: PlacesAddressInputProps) {
  const iso = normalizeCountryCode(countryCode).toLowerCase() || undefined;
  const { suggestions, search, clear, resolve } = usePlaceSuggestions(iso);

  const choose = async (prediction: google.maps.places.PlacePrediction) => {
    const parsed = await resolve(prediction);
    if (!parsed) return;
    if (parsed.address1) onChange(parsed.address1);
    onResolved?.(parsed);
  };

  return (
    <SuggestInput
      {...rest}
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
        search(event.target.value);
      }}
      suggestions={suggestions.map((prediction) => ({
        id: prediction.placeId,
        text: prediction.text.text,
        google: true,
        choose: () => void choose(prediction),
      }))}
      onClose={clear}
    />
  );
}

export function PlacesAddressInput(props: PlacesAddressInputProps) {
  const enabled = useGooglePlacesEnabled();
  if (!enabled) return <PlainAddressInput {...props} />;
  return <GoogleAddressInput {...props} />;
}
