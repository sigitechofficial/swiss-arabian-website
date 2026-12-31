"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { normalizeCountryCode } from "@/features/account/utils/addressRegions";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useGooglePlacesEnabled } from "./GooglePlacesProvider";
import type { ParsedStreetAddress } from "./parseGooglePlace";
import { usePlaceSuggestions } from "./usePlaceSuggestions";

/** Google's name, shown with its suggestions as its terms ask: this spelling, in every language. */
const GOOGLE_MAPS = "Google Maps";

/** White with dark text in dark mode too, so Google's name keeps one of the colours it allows. */
const PANEL =
  "fixed z-[10000] overflow-hidden rounded-xl border border-black/15 bg-white text-[var(--maps-list-text)] shadow-[0_18px_40px_-12px_rgba(36,31,27,0.28)]";
const OPTION = "flex min-h-10 cursor-pointer items-center rounded-lg px-3 py-2 text-start text-body-sm";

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
  onKeyDown,
  onBlur,
  ...rest
}: PlacesAddressInputProps) {
  const t = useShopCopy();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const iso = normalizeCountryCode(countryCode).toLowerCase() || undefined;
  const { suggestions, search, clear, resolve } = usePlaceSuggestions(iso);
  const [active, setActive] = useState(-1);
  const [place, setPlace] = useState<{ top: number; left: number; width: number } | null>(null);
  const open = suggestions.length > 0;

  // The list is drawn on the page itself, so no card or label around the field cuts it off or reads
  // it out as part of the field's name; it follows the field while the page moves.
  useLayoutEffect(() => {
    if (!open) return;
    const follow = () => {
      const box = inputRef.current?.getBoundingClientRect();
      if (box) setPlace({ top: box.bottom + 4, left: box.left, width: box.width });
    };
    follow();
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    return () => {
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
    };
  }, [open]);

  const close = () => {
    clear();
    setActive(-1);
  };

  const choose = async (prediction: google.maps.places.PlacePrediction) => {
    setActive(-1);
    const parsed = await resolve(prediction);
    if (!parsed) return;
    if (parsed.address1) onChange(parsed.address1);
    onResolved?.(parsed);
  };

  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (!open || event.defaultPrevented) return;
    const chosen = suggestions[active];
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const count = suggestions.length;
      // From the field itself (-1), up goes to the last one.
      setActive(event.key === "ArrowDown" ? (active + 1) % count : (Math.max(active, 0) - 1 + count) % count);
    } else if (event.key === "Enter" && chosen) {
      event.preventDefault();
      void choose(chosen);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };

  return (
    <>
      <input
        {...rest}
        ref={inputRef}
        value={value}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(event) => {
          onChange(event.target.value);
          setActive(-1);
          search(event.target.value);
        }}
        onKeyDown={onKey}
        onBlur={(event) => {
          onBlur?.(event);
          close();
        }}
      />
      {open && place
        ? createPortal(
            <div
              style={place}
              className={PANEL}
              // Keeps the cursor in the field, so a click on the list doesn't close it first.
              onMouseDown={(event) => event.preventDefault()}
            >
              <ul id={listId} role="listbox" aria-label={t("search.overlay.suggestions")} className="m-0 list-none p-1.5">
                {suggestions.map((prediction, index) => (
                  <li
                    key={prediction.placeId}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={index === active}
                    className={`${OPTION} ${index === active ? "bg-black/5" : ""}`}
                    onPointerEnter={() => setActive(index)}
                    onClick={() => void choose(prediction)}
                  >
                    <bdi className="min-w-0">{prediction.text.text}</bdi>
                  </li>
                ))}
              </ul>
              <p
                translate="no"
                className="m-0 whitespace-nowrap border-t border-black/15 px-3 py-1.5 font-[Roboto,sans-serif] text-caption font-normal tracking-normal text-[var(--maps-credit-text)]"
              >
                {GOOGLE_MAPS}
              </p>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

export function PlacesAddressInput(props: PlacesAddressInputProps) {
  const enabled = useGooglePlacesEnabled();
  if (!enabled) return <PlainAddressInput {...props} />;
  return <GoogleAddressInput {...props} />;
}
