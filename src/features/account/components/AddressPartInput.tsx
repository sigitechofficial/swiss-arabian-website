"use client";

import { useId, type ComponentProps } from "react";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { addressPartCode, latinDigits } from "../utils/addressFormats";
import type { AddressPartKey } from "../utils/addressRegions";
import { placeNameFor } from "../utils/placeNames";

/**
 * A city or area with the country's known ones suggested while typing (admin Settings → Address
 * regions); another one can always be typed. The stored name is the English one, with the Arabic
 * name beside it on an Arabic page. With suggestions, the browser's own autofill is off: its list
 * would cover them.
 */
export function PlaceInput({
  places,
  countryCode,
  autoComplete,
  ...input
}: ComponentProps<"input"> & { places: readonly string[]; countryCode: string }) {
  const locale = useShopLocale();
  const listId = useId();
  const suggested = places.length > 0;
  return (
    <>
      <input
        type="text"
        {...input}
        autoComplete={suggested ? "off" : autoComplete}
        list={suggested ? listId : undefined}
      />
      {suggested ? (
        <datalist id={listId}>
          {places.map((place) => (
            <option key={place} value={place} label={placeNameFor(countryCode, place, locale)} />
          ))}
        </datalist>
      ) : null}
    </>
  );
}

/** Parts typed as numbers on a phone (Kuwait's block, building, floor and flat are numbers). */
const NUMERIC_PARTS: ReadonlySet<AddressPartKey> = new Set(["block", "building", "floor", "flat"]);

/** The input of one part of a country's address format (UAE-G827), in every address form. */
export function AddressPartInput({
  partKey,
  countryCode,
  places,
  onChange,
  autoComplete = "off",
  ...input
}: Omit<ComponentProps<"input">, "onChange" | "value"> & {
  partKey: AddressPartKey;
  countryCode: string;
  value: string;
  /** Suggested for the area. */
  places: readonly string[];
  onChange: (value: string) => void;
}) {
  const code = addressPartCode(countryCode, partKey);
  const numeric = code ? code.numeric : NUMERIC_PARTS.has(partKey);
  return (
    <PlaceInput
      {...input}
      places={partKey === "area" ? places : []}
      countryCode={countryCode}
      pattern={code?.pattern}
      placeholder={code?.example}
      inputMode={numeric ? "numeric" : undefined}
      autoComplete={autoComplete}
      onChange={(event) => {
        const typed = code || numeric ? latinDigits(event.target.value) : event.target.value;
        onChange(partKey === "shortAddress" ? typed.toUpperCase() : typed);
      }}
    />
  );
}
