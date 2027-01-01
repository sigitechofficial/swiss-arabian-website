import { useEffect, useRef, useState } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import { parseGooglePlace, type ParsedStreetAddress } from "./parseGooglePlace";

/** Fewer letters than this find nothing useful, and every question to Google is counted. */
const MIN_LETTERS = 3;
const TYPING_PAUSE_MS = 250;

/** What a delivery address can be: a house, a building, a flat or a street (Google takes up to five). */
const ADDRESS_TYPES = ["street_address", "premise", "subpremise", "route"];
/** A city, a town or a village; small ones are known to Google only as a district of their region. */
const TOWN_TYPES = ["locality", "administrative_area_level_3", "administrative_area_level_2"];

/**
 * Address suggestions from Google's Places API (New). The key's Google project needs "Places API
 * (New)" and "Maps JavaScript API"; the older Places API is closed to new projects.
 * Towns are asked for in English, the language addresses store them in, whatever the page's is.
 * When Google doesn't answer, there are no suggestions and the field stays an ordinary one.
 */
export function usePlaceSuggestions(iso: string | undefined, find: "address" | "town" = "address") {
  const places = useMapsLibrary("places");
  const [suggestions, setSuggestions] = useState<google.maps.places.PlacePrediction[]>([]);
  // One token from the first letter to the chosen address: Google bills them as one search.
  const token = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const timer = useRef<number | undefined>(undefined);
  // Only the answer to the newest question may be shown.
  const newest = useRef(0);
  // Counts typing and choices: a chosen address is filled in unless the shopper did either since.
  const edits = useRef(0);

  const clear = () => {
    window.clearTimeout(timer.current);
    newest.current += 1;
    setSuggestions([]);
  };

  const search = (text: string) => {
    window.clearTimeout(timer.current);
    edits.current += 1;
    const question = (newest.current += 1);
    const input = text.trim();
    if (!places || input.length < MIN_LETTERS) {
      setSuggestions([]);
      return;
    }
    timer.current = window.setTimeout(async () => {
      token.current ??= new places.AutocompleteSessionToken();
      let found: google.maps.places.PlacePrediction[] = [];
      try {
        const answer = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input,
          ...(find === "town"
            ? { includedPrimaryTypes: TOWN_TYPES, language: "en" }
            : { includedPrimaryTypes: ADDRESS_TYPES }),
          ...(iso ? { includedRegionCodes: [iso] } : {}),
          sessionToken: token.current,
        });
        found = answer.suggestions.flatMap(({ placePrediction }) => placePrediction ?? []);
      } catch (error) {
        console.warn("Google address suggestions are not available", error);
      }
      if (question === newest.current) setSuggestions(found);
    }, TYPING_PAUSE_MS);
  };

  /** The chosen suggestion as address fields; null when typing or another choice came first. */
  const resolve = async (
    prediction: google.maps.places.PlacePrediction,
  ): Promise<ParsedStreetAddress | null> => {
    clear();
    const edit = (edits.current += 1);
    // Reading the place ends the search Google bills; the next letter starts a new one.
    token.current = null;
    const name = prediction.mainText?.text ?? prediction.text.text;
    let components: google.maps.places.AddressComponent[] = [];
    try {
      const { place } = await prediction.toPlace().fetchFields({ fields: ["addressComponents"] });
      components = place.addressComponents ?? [];
    } catch (error) {
      console.warn("Google could not read the chosen address", error);
    }
    return edit === edits.current ? parseGooglePlace(components, name) : null;
  };

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      newest.current += 1;
      edits.current += 1;
    },
    [],
  );

  return { suggestions, search, clear, resolve };
}
