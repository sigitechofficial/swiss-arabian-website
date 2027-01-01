"use client";

import {
  useId,
  useLayoutEffect,
  useState,
  type ComponentProps,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/** Google's name, shown with its suggestions as its terms ask: this spelling, in every language. */
const GOOGLE_MAPS = "Google Maps";

/** White with dark text in dark mode too, so Google's name keeps one of the colours it allows. */
const PANEL =
  "fixed z-[10000] overflow-hidden rounded-xl border border-black/15 bg-white text-[var(--maps-list-text)] shadow-[0_18px_40px_-12px_rgba(36,31,27,0.28)]";
const OPTION = "flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-start text-body-sm";

export type Suggestion = {
  id: string;
  text: string;
  /** Said after the text, in a quieter colour (a town's region). */
  hint?: string;
  /** From Google: its name is shown under the list. */
  google: boolean;
  choose: () => void;
};

/** A text field with a list of suggestions under it; the shopper can always type something else. */
export function SuggestInput({
  suggestions,
  onClose,
  onChange,
  onClick,
  onKeyDown,
  onBlur,
  ...rest
}: ComponentProps<"input"> & { suggestions: readonly Suggestion[]; onClose: () => void }) {
  const t = useShopCopy();
  const listId = useId();
  const [field, setField] = useState<HTMLInputElement | null>(null);
  const [active, setActive] = useState(-1);
  const [place, setPlace] = useState<{ top: number; left: number; width: number } | null>(null);
  const open = suggestions.length > 0;

  // The list is drawn on the page itself, so no card or label around the field cuts it off or reads
  // it out as part of the field's name; it follows the field while the page moves.
  useLayoutEffect(() => {
    if (!open || !field) return;
    const follow = () => {
      const box = field.getBoundingClientRect();
      setPlace({ top: box.bottom + 4, left: box.left, width: box.width });
    };
    follow();
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    return () => {
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
    };
  }, [open, field]);

  const close = () => {
    onClose();
    setActive(-1);
  };
  const choose = (suggestion: Suggestion) => {
    setActive(-1);
    suggestion.choose();
  };
  const moveTo = (index: number) => {
    setActive(index);
    document.getElementById(`${listId}-${index}`)?.scrollIntoView?.({ block: "nearest" });
  };

  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (!open || event.defaultPrevented) return;
    const chosen = suggestions[active];
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const count = suggestions.length;
      // From the field itself (-1), up goes to the last one.
      moveTo(event.key === "ArrowDown" ? (active + 1) % count : (Math.max(active, 0) - 1 + count) % count);
    } else if (event.key === "Enter" && chosen) {
      event.preventDefault();
      choose(chosen);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };

  const firstGoogle = suggestions.findIndex((suggestion) => suggestion.google);
  return (
    <>
      <input
        {...rest}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        onClick={(event) => {
          setField(event.currentTarget);
          onClick?.(event);
        }}
        onChange={(event) => {
          setField(event.currentTarget);
          setActive(-1);
          onChange?.(event);
        }}
        onKeyDown={(event) => {
          setField(event.currentTarget);
          onKey(event);
        }}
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
              <ul
                id={listId}
                role="listbox"
                aria-label={t("search.overlay.suggestions")}
                className="m-0 max-h-72 list-none overflow-y-auto p-1.5"
              >
                {suggestions.map((suggestion, index) => (
                  <li
                    key={suggestion.id}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={index === active}
                    className={`${OPTION} ${index === active ? "bg-black/5" : ""} ${index > 0 && index === firstGoogle ? "mt-1 border-t border-black/10" : ""}`}
                    onPointerEnter={() => setActive(index)}
                    onClick={() => choose(suggestion)}
                  >
                    <bdi className="min-w-0">{suggestion.text}</bdi>
                    {suggestion.hint ? (
                      <span className="shrink-0 text-caption text-[var(--maps-credit-text)]">{suggestion.hint}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
              {firstGoogle >= 0 ? (
                <p
                  translate="no"
                  className="m-0 whitespace-nowrap border-t border-black/15 px-3 py-1.5 font-[Roboto,sans-serif] text-caption font-normal tracking-normal text-[var(--maps-credit-text)]"
                >
                  {GOOGLE_MAPS}
                </p>
              ) : null}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
