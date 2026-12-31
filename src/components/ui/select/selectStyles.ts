/** Looks shared by the site's dropdowns (Select, Combobox, MultiSelect). */

export type SelectVariant = "pill" | "field" | "compact";

export const selectTriggers: Record<SelectVariant, string> = {
  // Toolbars (sort): the glassy pill the listing used for its select. Phones and tablets: the
  // "Filters" button's white pill beside it, so the toolbar's two controls are one look (2026-12-21).
  pill: "inline-flex min-h-8 min-w-[9.5rem] max-w-[14rem] cursor-pointer items-center justify-between gap-2 rounded-full border border-white/70 bg-white/55 py-[0.2rem] ps-[0.8rem] pe-[0.65rem] text-caption font-medium text-brand-ink shadow-[0_8px_24px_-10px_rgba(10,6,3,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-[18px] transition-[border-color,background-color,box-shadow] hover:border-[color-mix(in_srgb,var(--brand-accent)_35%,transparent)] hover:bg-white/70 focus-visible:border-brand-accent focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brand-accent)_14%,transparent)] focus-visible:outline-none aria-expanded:border-brand-accent aria-expanded:bg-white max-[860px]:min-h-9 max-[860px]:w-auto max-[860px]:min-w-0 max-[860px]:max-w-none max-[860px]:rounded-full max-[860px]:border-[var(--brand-line)] max-[860px]:bg-white max-[860px]:shadow-none max-[860px]:backdrop-blur-none max-[860px]:ps-[0.85rem] max-[860px]:pe-[0.7rem] max-[860px]:text-caption max-[860px]:font-semibold max-[860px]:tracking-[0.04em]",
  // Forms (checkout, account): the size and border of the site's text fields.
  field: "flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-[var(--brand-line)] bg-white px-3.5 text-start text-base text-brand-ink transition-[border-color,box-shadow] hover:border-[color-mix(in_srgb,var(--brand-accent)_45%,transparent)] focus-visible:border-brand-accent focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brand-accent)_14%,transparent)] focus-visible:outline-none aria-expanded:border-brand-accent aria-invalid:border-[#b42318] disabled:cursor-not-allowed disabled:opacity-60",
  // Small inline controls (a review sort, a header market/language switch).
  compact: "inline-flex min-h-9 cursor-pointer items-center justify-between gap-2 rounded-full border border-[var(--brand-line)] bg-white px-3 text-label font-medium text-brand-ink transition-[border-color,box-shadow] hover:border-[color-mix(in_srgb,var(--brand-accent)_45%,transparent)] focus-visible:border-brand-accent focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brand-accent)_14%,transparent)] focus-visible:outline-none aria-expanded:border-brand-accent",
};

/** What an empty dropdown says; a form may give it the colour and size of its placeholders (`--field-empty`, `--field-empty-size`). */
export const EMPTY_TEXT = "text-[var(--field-empty,var(--brand-muted))] text-[length:var(--field-empty-size,inherit)]";

export const dropdownPanel =
  "absolute end-0 top-[calc(100%+6px)] z-[1300] w-max min-w-full max-w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-[var(--brand-line)] bg-white shadow-[0_18px_40px_-12px_rgba(36,31,27,0.28)]";

/** The scrolling list inside a dropdown panel. */
export const dropdownList = "max-h-[min(22rem,60vh)] overflow-y-auto p-1.5";

export const optionBase =
  "flex min-h-10 cursor-pointer items-center justify-between gap-4 rounded-lg px-3 text-body-sm text-brand-ink aria-disabled:cursor-not-allowed aria-disabled:opacity-45";

export const optionSheet = "min-h-12 text-base";

export const optionActive = "bg-brand-surface";

export const optionSelected = "font-semibold text-brand-accent";

export const searchInput =
  "h-10 w-full rounded-[10px] border border-[var(--brand-line)] bg-white px-3 text-base text-brand-ink outline-none placeholder:text-[var(--brand-muted)] focus:border-brand-accent focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brand-accent)_14%,transparent)] min-[600px]:text-body-sm";

/** Index of the next option that can be chosen, from `from` in direction `step` (wraps). */
export function nextEnabled(options: { disabled?: boolean }[], from: number, step: 1 | -1): number {
  const count = options.length;
  for (let i = 0; i < count; i += 1) {
    const index = (from + step * i + count * 2) % count;
    if (!options[index]?.disabled) return index;
  }
  return from;
}
