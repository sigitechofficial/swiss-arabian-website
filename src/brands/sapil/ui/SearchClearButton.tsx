"use client";

import { CloseIcon, cx } from "./shared";

/**
 * The ✕ that empties a search field, as Swiss Arabian's (owner 2026-12-31: "why clear? why not x
 * icon"): inside the field at its end, a 44px tap area, the wording as its name only. The caller
 * shows it only while there is text and keeps the focus in the field.
 */
export function SearchClearButton({ label, onClear, className }: { label: string; onClear: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClear}
      // The field's own icon rule sizes every svg in it: this one stays small.
      className={cx(
        "grid shrink-0 place-items-center size-[44px] rounded-full border-0 bg-transparent p-0 text-sapil-muted cursor-pointer [transition:color_.18s] hover:text-sapil-ink focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-sapil-ink [&>svg]:!size-[16px] [&>svg]:!text-current",
        className,
      )}
    >
      <CloseIcon />
    </button>
  );
}
