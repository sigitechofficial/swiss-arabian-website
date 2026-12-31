"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { focusInOverlay, showRow } from "@/lib/layout/overlayFocus";
import { BottomSheet } from "../BottomSheet";
import { SHEET_QUERY, useMediaQuery } from "./useMediaQuery";
import {
  dropdownList,
  dropdownPanel,
  nextEnabled,
  optionActive,
  optionBase,
  optionSelected,
  optionSheet,
  selectTriggers,
  type SelectVariant,
} from "./selectStyles";

export type { SelectVariant };

export type SelectOption<T extends string = string> = {
  value: T;
  label: string;
  /** A second line under the label, in the list only ("Welcome customers and help them find a scent"). */
  note?: string;
  disabled?: boolean;
  /** Shown before the label (e.g. a flag). */
  leading?: ReactNode;
  /** "auto" for text a person wrote (an address): it reads, and is cut off, in its own direction. */
  dir?: "auto";
  /** The label's language, when it isn't the page's (a language switcher's own names). */
  lang?: string;
};

export function SelectChevron({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 12 12" className={`size-2.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M2.5 4.5 6 8l3.5-3.5" />
    </svg>
  );
}

export function SelectCheck() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}

/**
 * The site's one dropdown (U113). Replaces the browser's select everywhere: the same type, colours,
 * selected state and keyboard on every device; a dropdown under the button, and on a phone the same
 * list as a sheet from the bottom.
 *
 * - Keyboard: arrows, Home/End, typing a letter jumps to the next option starting with it,
 *   Enter/Space choose, Escape or a click outside close; focus returns to the button.
 * - Screen readers: a button that opens a listbox, named by its label and current value.
 * - Forms: with `name`, a hidden native select carries the value, so form posts and the browser's
 *   address autofill (`autoComplete`) keep working.
 */
export function Select<T extends string = string>({
  label,
  labelHidden = false,
  value,
  options,
  onChange,
  placeholder,
  variant = "field",
  name,
  required,
  autoComplete,
  disabled,
  invalid,
  describedBy,
  id: idProp,
  className = "",
  labelClassName = "",
  renderLabel,
  triggerClassName,
  triggerAriaLabel,
  externalLabelId,
  buttonId: buttonIdProp,
}: {
  /** What the control chooses ("Sort by", "Emirate"). Shown unless `labelHidden`. */
  label: string;
  labelHidden?: boolean;
  /** The chosen value ("" for none yet). */
  value: T | "";
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  /** Shown while nothing is chosen. */
  placeholder?: string;
  variant?: SelectVariant;
  name?: string;
  required?: boolean;
  autoComplete?: string;
  disabled?: boolean;
  invalid?: boolean;
  /** Id of a hint or error under the field. */
  describedBy?: string;
  id?: string;
  className?: string;
  labelClassName?: string;
  /** Custom content of the trigger for the chosen option (e.g. a flag before a country). */
  renderLabel?: (option: SelectOption<T>) => ReactNode;
  /** Replaces the variant's look (a control that keeps its own trigger, e.g. a header switch). */
  triggerClassName?: string;
  /** The trigger's name when its content isn't text a screen reader can read on its own. */
  triggerAriaLabel?: string;
  /** Id of a label the surrounding field already shows (its `<label for>` points at `buttonId`). */
  externalLabelId?: string;
  /** The trigger's id, when a surrounding `<label for>` names it. */
  buttonId?: string;
}) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const labelId = externalLabelId ?? `${id}-label`;
  const buttonId = buttonIdProp ?? `${id}-button`;
  const listId = `${id}-list`;
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const sheet = useMediaQuery(SHEET_QUERY);
  const selectedIndex = options.findIndex((item) => item.value === value);
  const current = selectedIndex >= 0 ? options[selectedIndex] : null;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(Math.max(0, selectedIndex));

  const firstEnabled = (from: number, step: 1 | -1) => nextEnabled(options, from, step);

  const openMenu = () => {
    if (disabled) return;
    setActive(selectedIndex >= 0 ? selectedIndex : firstEnabled(0, 1));
    setOpen(true);
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };
  const choose = (index: number) => {
    const picked = options[index];
    if (!picked || picked.disabled) return;
    close(true);
    if (picked.value !== value) onChange(picked.value);
  };

  useEffect(() => {
    if (!open) return;
    if (sheet) focusInOverlay(listRef.current);
    else listRef.current?.focus();
    showRow(listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]'));
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open, sheet]);

  useEffect(() => {
    if (!open) return;
    showRow(listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(`${id}-option-${active}`)}`));
  }, [active, open, id]);

  const typeAhead = (key: string) => {
    if (key.length !== 1) return false;
    const letter = key.toLocaleLowerCase();
    const count = options.length;
    for (let i = 1; i <= count; i += 1) {
      const index = (active + i) % count;
      const item = options[index];
      if (item && !item.disabled && item.label.toLocaleLowerCase().startsWith(letter)) {
        setActive(index);
        return true;
      }
    }
    return false;
  };

  const onButtonKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openMenu();
    }
  };

  const onListKey = (event: KeyboardEvent<HTMLUListElement>) => {
    const last = options.length - 1;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((index) => firstEnabled(index >= last ? 0 : index + 1, 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActive((index) => firstEnabled(index <= 0 ? last : index - 1, -1));
        break;
      case "Home":
        event.preventDefault();
        setActive(firstEnabled(0, 1));
        break;
      case "End":
        event.preventDefault();
        setActive(firstEnabled(last, -1));
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(active);
        break;
      case "Escape":
        event.preventDefault();
        close(true);
        break;
      case "Tab":
        close(false);
        break;
      default:
        if (typeAhead(event.key)) event.preventDefault();
        break;
    }
  };

  const list = (
    <ul
      ref={listRef}
      id={listId}
      role="listbox"
      tabIndex={-1}
      aria-labelledby={labelId}
      aria-activedescendant={options.length ? `${id}-option-${active}` : undefined}
      className="m-0 list-none p-0 outline-none"
      onKeyDown={onListKey}
    >
      {options.map((item, index) => {
        const selected = index === selectedIndex;
        return (
          <li
            key={item.value}
            id={`${id}-option-${index}`}
            role="option"
            aria-selected={selected}
            aria-disabled={item.disabled || undefined}
            className={`${optionBase} ${sheet ? optionSheet : ""} ${item.note ? "py-1.5" : ""} ${index === active ? optionActive : ""} ${selected ? optionSelected : ""}`}
            lang={item.lang}
            onPointerEnter={() => setActive(index)}
            onClick={() => choose(index)}
          >
            <span className="flex min-w-0 items-center gap-2">
              {item.leading}
              <span className="min-w-0" dir={item.dir}>
                {item.label}
                {item.note ? <span className="block text-caption leading-4.5 font-normal text-[var(--brand-muted)]">{item.note}</span> : null}
              </span>
            </span>
            {selected ? <SelectCheck /> : null}
          </li>
        );
      })}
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
        onKeyDown={onButtonKey}
      >
        <span className={`truncate ${current ? "" : "text-[var(--brand-muted)]"}`} dir={current?.dir}>
          {current ? (renderLabel ? renderLabel(current) : current.label) : (placeholder ?? "")}
        </span>
        <SelectChevron open={open} />
      </button>
      {name ? (
        // Form posts and address autofill read this; shoppers use the button.
        <select
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          name={name}
          required={required}
          autoComplete={autoComplete}
          disabled={disabled}
          value={value}
          onChange={(event) => {
            const next = options.find((item) => item.value === event.target.value);
            if (next && !next.disabled) onChange(next.value);
          }}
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
        <div ref={panelRef} className={dropdownPanel}>
          <div className={dropdownList}>{list}</div>
        </div>
      ) : null}
      <BottomSheet open={open && sheet} onClose={() => close(true)} title={label} panelRef={panelRef}>
        {list}
      </BottomSheet>
    </div>
  );
}
