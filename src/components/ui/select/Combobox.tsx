"use client";

import { Fragment, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { focusInOverlay, showRow } from "@/lib/layout/overlayFocus";
import { BottomSheet } from "../BottomSheet";
import { SelectCheck, SelectChevron } from "./Select";
import { SHEET_QUERY, useMediaQuery } from "./useMediaQuery";
import { rankComboboxOptions } from "./comboboxSearch";
import {
  dropdownList,
  dropdownPanel,
  EMPTY_TEXT,
  nextEnabled,
  optionActive,
  optionBase,
  optionSelected,
  optionSheet,
  searchInput,
  selectTriggers,
  type SelectVariant,
} from "./selectStyles";

/** Secondary text (headings, hints, the trailing note): the theme's ink-2, with a fallback where a brand has none. */
const MUTED_TEXT = "text-[var(--brand-muted)]";

export type ComboboxOption<T extends string = string> = {
  value: T;
  label: string;
  /** Other words that find it (a dial code, an English name, a code). */
  keywords?: string[];
  disabled?: boolean;
  /** Shown before the label (e.g. a flag). */
  leading?: ReactNode;
  /** Shown after the label, muted (e.g. "+971"). */
  trailing?: ReactNode;
  /**
   * The heading of the group the option opens or continues (e.g. "Suggested"). Shown above the
   * group while nothing is typed; a search lists the options by how well they match.
   */
  group?: string;
};

/** Every word typed must start a word of the label or keywords, in any order, ignoring case and accents. */
export function comboboxMatches(option: { label: string; keywords?: string[] }, query: string): boolean {
  const fold = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase();
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = [option.label, ...(option.keywords ?? [])].map(fold);
  const parts = haystack.flatMap((text) => [text, ...text.split(/[\s,()+./-]+/)]).filter(Boolean);
  return words.every((word) => parts.some((part) => part.startsWith(word)));
}

/**
 * The site's dropdown with search (U114): for long lists (countries, cities). A button opens a
 * search box above the list; typing filters it. Keyboard from the search box: arrows move, Enter
 * chooses, Escape closes. On a phone it opens in the bottom sheet, like every dropdown.
 */
export function Combobox<T extends string = string>({
  label,
  labelHidden = false,
  value,
  options,
  onChange,
  placeholder,
  searchPlaceholder,
  noMatch,
  variant = "field",
  triggerClassName,
  triggerAriaLabel,
  renderTrigger,
  name,
  required,
  autoComplete,
  disabled,
  invalid,
  describedBy,
  id: idProp,
  className = "",
  labelClassName = "",
  panelClassName = "",
  externalLabelId,
  buttonId: buttonIdProp,
}: {
  label: string;
  labelHidden?: boolean;
  value: T | "";
  options: ComboboxOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  /** Shown when nothing matches the search. */
  noMatch?: string;
  variant?: SelectVariant;
  /** Replaces the variant's look (a control that keeps its own trigger, e.g. the phone code). */
  triggerClassName?: string;
  /** The trigger's name when its content isn't text a screen reader can read on its own. */
  triggerAriaLabel?: string;
  renderTrigger?: (option: ComboboxOption<T> | null) => ReactNode;
  name?: string;
  required?: boolean;
  autoComplete?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  id?: string;
  className?: string;
  labelClassName?: string;
  panelClassName?: string;
  /** Id of a label the surrounding field already shows (its `<label for>` points at `buttonId`). */
  externalLabelId?: string;
  /** The trigger's id, when a surrounding `<label for>` names it. */
  buttonId?: string;
}) {
  const t = useShopCopy();
  const autoId = useId();
  const id = idProp ?? autoId;
  const labelId = externalLabelId ?? `${id}-label`;
  const buttonId = buttonIdProp ?? `${id}-button`;
  const listId = `${id}-list`;
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const sheet = useMediaQuery(SHEET_QUERY);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const current = options.find((item) => item.value === value) ?? null;
  // Best matches first (UAE-G671): a whole word or code, then starts, then contains, then a
  // close spelling when nothing else matches. No search: the list's own order.
  const shown = useMemo(() => rankComboboxOptions(options, query).map((found) => found.option), [options, query]);

  const openMenu = () => {
    if (disabled) return;
    setQuery("");
    const index = options.findIndex((item) => item.value === value);
    setActive(index >= 0 ? index : nextEnabled(options, 0, 1));
    setOpen(true);
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    setQuery("");
    if (refocus) buttonRef.current?.focus();
  };
  const choose = (option: ComboboxOption<T> | undefined) => {
    if (!option || option.disabled) return;
    close(true);
    if (option.value !== value) onChange(option.value);
  };

  useEffect(() => {
    if (!open) return;
    if (sheet) focusInOverlay(inputRef.current);
    else inputRef.current?.focus();
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open, sheet]);

  useEffect(() => {
    if (!open) return;
    showRow(listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(`${id}-option-${active}`)}`));
  }, [active, open, id]);

  const onSearch = (next: string) => {
    setQuery(next);
    const first = shownFor(next);
    setActive(first >= 0 ? first : 0);
  };
  const shownFor = (text: string) => {
    const first = rankComboboxOptions(options, text).find((found) => !found.option.disabled);
    return first ? options.indexOf(first.option) : -1;
  };

  const onInputKey = (event: KeyboardEvent<HTMLInputElement>) => {
    const visible = shown.map((item) => options.indexOf(item)).filter((index) => !options[index]?.disabled);
    const position = visible.indexOf(active);
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (visible.length) setActive(visible[position < 0 || position >= visible.length - 1 ? 0 : position + 1]!);
        break;
      case "ArrowUp":
        event.preventDefault();
        if (visible.length) setActive(visible[position <= 0 ? visible.length - 1 : position - 1]!);
        break;
      case "Enter":
        event.preventDefault();
        choose(options[active] && shown.includes(options[active]!) ? options[active] : undefined);
        break;
      case "Escape":
        event.preventDefault();
        close(true);
        break;
      case "Tab":
        close(false);
        break;
      default:
        break;
    }
  };

  const search = (
    <div className={sheet ? "px-2 pb-2" : "border-b border-[var(--brand-line)] p-2"}>
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-expanded="true"
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown.length ? `${id}-option-${active}` : undefined}
        aria-label={searchPlaceholder ?? t("ui.select.search")}
        autoComplete="off"
        className={searchInput}
        placeholder={searchPlaceholder ?? t("ui.select.search")}
        value={query}
        onChange={(event) => onSearch(event.target.value)}
        onKeyDown={onInputKey}
      />
    </div>
  );

  const list = (
    <ul ref={listRef} id={listId} role="listbox" aria-labelledby={labelId} className="m-0 list-none p-0">
      {shown.map((item, position) => {
        const index = options.indexOf(item);
        const selected = item.value === value;
        const heading = !query.trim() && item.group && item.group !== shown[position - 1]?.group ? item.group : null;
        return (
          <Fragment key={item.value}>
            {heading ? (
              <li role="presentation" className={`px-3 pb-1 pt-2 text-caption font-semibold ${MUTED_TEXT}`}>
                {heading}
              </li>
            ) : null}
            <li
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={selected}
              aria-disabled={item.disabled || undefined}
              className={`${optionBase} justify-start ${sheet ? optionSheet : ""} ${index === active ? optionActive : ""} ${selected ? optionSelected : ""}`}
              onPointerEnter={() => setActive(index)}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(item)}
            >
              {item.leading}
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.trailing ? <span className={`shrink-0 ${MUTED_TEXT}`}>{item.trailing}</span> : null}
              {selected ? <SelectCheck /> : null}
            </li>
          </Fragment>
        );
      })}
      {shown.length === 0 ? (
        <li role="presentation" className={`px-3 py-3 text-body-sm ${MUTED_TEXT}`}>
          {noMatch ?? t("ui.select.noMatch")}
        </li>
      ) : null}
    </ul>
  );

  return (
    <div className={`relative min-w-0 ${className}`} ref={rootRef}>
      {externalLabelId ? null : (
        <span id={labelId} className={labelHidden ? "sr-only" : labelClassName}>
          {label}
        </span>
      )}
      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        className={triggerClassName ?? selectTriggers[variant]}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={triggerAriaLabel}
        aria-labelledby={triggerAriaLabel ? undefined : labelId}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        aria-required={required || undefined}
        disabled={disabled}
        onClick={() => (open ? close(false) : openMenu())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openMenu();
          }
        }}
      >
        {renderTrigger ? (
          renderTrigger(current)
        ) : (
          <span className={`flex min-w-0 items-center gap-2 truncate ${current ? "" : EMPTY_TEXT}`}>
            {current?.leading}
            <span className="truncate">{current ? current.label : (placeholder ?? "")}</span>
          </span>
        )}
        <SelectChevron open={open} />
      </button>
      {name ? (
        <select
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          name={name}
          required={required}
          autoComplete={autoComplete}
          disabled={disabled}
          value={value}
          onChange={(event) => choose(options.find((item) => item.value === event.target.value))}
        >
          <option value="">{placeholder ?? ""}</option>
          {options.map((item) => (
            <option key={item.value} value={item.value} disabled={item.disabled}>
              {item.label}
            </option>
          ))}
        </select>
      ) : null}
      {open && !sheet ? (
        <div ref={panelRef} className={`${dropdownPanel} start-0 end-auto min-w-[16rem] ${panelClassName}`}>
          {search}
          <div className={dropdownList}>{list}</div>
        </div>
      ) : null}
      <BottomSheet open={open && sheet} onClose={() => close(true)} title={label} panelRef={panelRef}>
        {search}
        {list}
      </BottomSheet>
    </div>
  );
}
