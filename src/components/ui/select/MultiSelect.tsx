"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { focusInOverlay, showRow } from "@/lib/layout/overlayFocus";
import { BottomSheet } from "../BottomSheet";
import { comboboxMatches, type ComboboxOption } from "./Combobox";
import { SelectChevron } from "./Select";
import { SHEET_QUERY, useMediaQuery } from "./useMediaQuery";
import {
  dropdownList,
  dropdownPanel,
  optionActive,
  optionBase,
  optionSheet,
  searchInput,
  selectTriggers,
  type SelectVariant,
} from "./selectStyles";

export type MultiSelectOption<T extends string = string> = ComboboxOption<T>;

function Box({ checked }: { checked: boolean }) {
  return (
    <span
      className={`flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border ${
        checked ? "border-brand-accent bg-brand-accent text-white" : "border-[var(--brand-line)] bg-white"
      }`}
      aria-hidden="true"
    >
      {checked ? (
        <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
      ) : null}
    </span>
  );
}

/**
 * The site's dropdown for several choices (U114): a checkbox list, with search for long lists.
 * The button says what is chosen (the names while they fit, else "3 selected"). Space or Enter
 * toggles the highlighted option; Clear empties the choice; Done (or Escape) closes. On a phone it
 * opens in the bottom sheet.
 */
export function MultiSelect<T extends string = string>({
  label,
  labelHidden = false,
  values,
  options,
  onChange,
  placeholder,
  searchable = false,
  searchPlaceholder,
  noMatch,
  variant = "field",
  disabled,
  describedBy,
  id: idProp,
  className = "",
  labelClassName = "",
  /** At most this many names on the button before it says "N selected". */
  namesOnButton = 2,
  invalid,
  required,
  triggerClassName,
  externalLabelId,
  buttonId: buttonIdProp,
}: {
  label: string;
  labelHidden?: boolean;
  values: T[];
  options: MultiSelectOption<T>[];
  onChange: (values: T[]) => void;
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  noMatch?: string;
  variant?: SelectVariant;
  disabled?: boolean;
  describedBy?: string;
  id?: string;
  className?: string;
  labelClassName?: string;
  namesOnButton?: number;
  invalid?: boolean;
  required?: boolean;
  /** Replaces the variant's look. */
  triggerClassName?: string;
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
  const chosen = useMemo(() => new Set(values), [values]);
  const shown = useMemo(
    () => (searchable ? options.filter((item) => comboboxMatches(item, query)) : options),
    [options, query, searchable],
  );

  const chosenLabels = options.filter((item) => chosen.has(item.value)).map((item) => item.label);
  const summary =
    chosenLabels.length === 0
      ? (placeholder ?? "")
      : chosenLabels.length <= namesOnButton
        ? chosenLabels.join(", ")
        : t("ui.select.selectedCount", { count: chosenLabels.length });

  const openMenu = () => {
    if (disabled) return;
    setQuery("");
    setActive(Math.max(0, options.findIndex((item) => !item.disabled)));
    setOpen(true);
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    setQuery("");
    if (refocus) buttonRef.current?.focus();
  };
  const toggle = (option: MultiSelectOption<T> | undefined) => {
    if (!option || option.disabled) return;
    onChange(
      chosen.has(option.value)
        ? values.filter((value) => value !== option.value)
        : // Keep the options' order, whatever order they were picked in.
          options.filter((item) => item.value === option.value || chosen.has(item.value)).map((item) => item.value),
    );
  };

  useEffect(() => {
    if (!open) return;
    const target = searchable ? inputRef.current : listRef.current;
    if (sheet) focusInOverlay(target);
    else target?.focus();
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open, sheet, searchable]);

  useEffect(() => {
    if (!open) return;
    showRow(listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(`${id}-option-${active}`)}`));
  }, [active, open, id]);

  const onKey = (event: KeyboardEvent<HTMLElement>) => {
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
      case "Home":
        if (searchable) break;
        event.preventDefault();
        if (visible.length) setActive(visible[0]!);
        break;
      case "End":
        if (searchable) break;
        event.preventDefault();
        if (visible.length) setActive(visible[visible.length - 1]!);
        break;
      case "Enter":
        event.preventDefault();
        toggle(options[active]);
        break;
      case " ":
        // In the search box a space is part of the search.
        if (searchable && event.currentTarget === inputRef.current) break;
        event.preventDefault();
        toggle(options[active]);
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

  const activeId = shown.length ? `${id}-option-${active}` : undefined;

  const list = (
    <ul
      ref={listRef}
      id={listId}
      role="listbox"
      aria-multiselectable="true"
      aria-labelledby={labelId}
      tabIndex={searchable ? undefined : -1}
      aria-activedescendant={searchable ? undefined : activeId}
      className="m-0 list-none p-0 outline-none"
      onKeyDown={searchable ? undefined : onKey}
    >
      {shown.map((item) => {
        const index = options.indexOf(item);
        const checked = chosen.has(item.value);
        return (
          <li
            key={item.value}
            id={`${id}-option-${index}`}
            role="option"
            aria-selected={checked}
            aria-disabled={item.disabled || undefined}
            className={`${optionBase} justify-start ${sheet ? optionSheet : ""} ${index === active ? optionActive : ""}`}
            onPointerEnter={() => setActive(index)}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => toggle(item)}
          >
            <Box checked={checked} />
            {item.leading}
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.trailing ? <span className="shrink-0 text-[var(--brand-muted)]">{item.trailing}</span> : null}
          </li>
        );
      })}
      {shown.length === 0 ? (
        <li role="presentation" className="px-3 py-3 text-body-sm text-[var(--brand-muted)]">
          {noMatch ?? t("ui.select.noMatch")}
        </li>
      ) : null}
    </ul>
  );

  const search = searchable ? (
    <div className={sheet ? "px-2 pb-2" : "border-b border-[var(--brand-line)] p-2"}>
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-expanded="true"
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        aria-label={searchPlaceholder ?? t("ui.select.search")}
        autoComplete="off"
        className={searchInput}
        placeholder={searchPlaceholder ?? t("ui.select.search")}
        value={query}
        onChange={(event) => {
          const next = event.target.value;
          setQuery(next);
          const first = options.findIndex((item) => !item.disabled && comboboxMatches(item, next));
          setActive(first >= 0 ? first : 0);
        }}
        onKeyDown={onKey}
      />
    </div>
  ) : null;

  const footer = (
    <div className={`flex items-center justify-between gap-3 ${sheet ? "px-2 pt-3" : "border-t border-[var(--brand-line)] px-3 py-2"}`}>
      <button
        type="button"
        className="min-h-9 cursor-pointer border-0 bg-transparent px-1 text-label font-semibold text-brand-accent underline underline-offset-2 disabled:cursor-default disabled:opacity-40 disabled:no-underline"
        disabled={values.length === 0}
        onClick={() => onChange([])}
      >
        {t("ui.select.clear")}
      </button>
      <button
        type="button"
        className="min-h-9 cursor-pointer rounded-full border-0 bg-brand-accent px-4 text-label font-semibold text-white max-[599px]:min-h-11 max-[599px]:px-6"
        onClick={() => close(true)}
      >
        {t("ui.select.done")}
      </button>
    </div>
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
        aria-labelledby={labelId}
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
        <span className={`truncate ${chosenLabels.length ? "" : "text-[var(--brand-muted)]"}`}>{summary}</span>
        <SelectChevron open={open} />
      </button>
      {open && !sheet ? (
        <div ref={panelRef} className={`${dropdownPanel} start-0 end-auto min-w-[16rem]`}>
          {search}
          <div className={dropdownList}>{list}</div>
          {footer}
        </div>
      ) : null}
      <BottomSheet open={open && sheet} onClose={() => close(true)} title={label} panelRef={panelRef}>
        {search}
        {list}
        {footer}
      </BottomSheet>
    </div>
  );
}
