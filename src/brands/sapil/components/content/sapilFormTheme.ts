/**
 * The shared website forms (Website → Forms) in Sapil's colours: the forms read the house's colour
 * variables, so a Sapil wrapper points them at Sapil's ink, lines and black buttons (owner 2027-01-01).
 */
export const SAPIL_FORM_THEME = [
  "[--color-d2-espresso:var(--sapil-ink)] [--color-d2-cocoa:var(--sapil-ink-2)] [--color-d2-linen:var(--sapil-sand)]",
  "[--color-d2-ivory:var(--sapil-paper)] [--color-copper:var(--sapil-accent)] [--color-copper-deep:var(--sapil-ink)]",
  "[--sa-border-input:var(--sapil-line-2)] [--sa-border-focus:var(--sapil-accent)] [--sa-bg-surface:var(--sapil-white)]",
  "[--sa-action-primary:var(--sapil-accent)] [--field-empty:color-mix(in_srgb,var(--sapil-ink)_38%,white)] [--quiet-line:var(--sapil-line-2)] [--quiet-empty:color-mix(in_srgb,var(--sapil-ink)_38%,white)]",
].join(" ");
