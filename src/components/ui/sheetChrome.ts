/**
 * The iOS look every sheet from the bottom of a phone screen shares (`BottomSheet`, `ContentModal`;
 * owner, 2026-12-26): round top corners, a slim grab handle close to the edge, and a soft grey close
 * disc on the title's own line.
 */

/** 16px at least: a brand's panels may be nearly square (Swiss Arabian 4px), a sheet is not. */
export const sheetCorners = "rounded-t-[max(16px,var(--brand-panel-radius))]";

/** 36 by 5px, as on iOS. */
export const sheetGrab =
  "h-[5px] w-9 rounded-full bg-[color-mix(in_srgb,var(--brand-ink)_22%,transparent)]";

/** A 30px disc to see, 44px to tap; no taller than the title, so it adds no height to the header. */
export const sheetClose =
  "relative inline-flex size-[30px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-[color-mix(in_srgb,var(--brand-ink)_8%,transparent)] p-0 text-[color-mix(in_srgb,var(--brand-ink)_70%,transparent)] transition-colors before:absolute before:-inset-[7px] before:content-[''] hover:bg-[color-mix(in_srgb,var(--brand-ink)_14%,transparent)] hover:text-[var(--brand-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-accent)] [&_svg]:size-[15px]";
