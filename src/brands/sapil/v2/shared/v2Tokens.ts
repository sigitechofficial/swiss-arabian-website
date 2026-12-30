/**
 * Sapil v2 colours are tokens in Sapil's own token file (`brands/sapil/theme.css`, `--sapil-v2-*`, UAE-G455):
 * page code names them. `v2Var` is the token for CSS; `v2Colour` reads its value where a script needs the
 * colour itself (GSAP colour tweens, the 3D scene).
 */
export const v2Var = (name: string) => `var(--sapil-v2-${name})`;

/** The colour a `var(--…)` value stands for on `el` (any element inside the Sapil page); other values as they are. */
export function v2Colour(value: string, el: Element | null = typeof document === "undefined" ? null : document.documentElement.querySelector("[data-brand]")): string {
  const token = /^var\((--[\w-]+)\)$/.exec(value.trim());
  if (!token || !el) return value;
  return getComputedStyle(el).getPropertyValue(token[1]).trim() || value;
}
