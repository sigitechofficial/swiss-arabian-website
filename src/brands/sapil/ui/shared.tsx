import type {
  AnchorHTMLAttributes,
  ComponentType,
  CSSProperties,
  ReactNode,
} from "react";

/** Join class names, skipping falsy values. */
/** One vertical rhythm for page sections (desktop / tablet / phone): home and product pages. */
// Swiss Arabian's rhythm (owner 2026-12-29: "keep the gaps between the sections the same as Swiss Arabian"):
// 16px on phones growing to 20px, top and bottom.
export const SECTION_PAD = "py-[clamp(1rem,2vw,1.25rem)]";

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/** The nine v9 pastels. Nothing else should invent a tint. */
export const SAPIL_PASTELS = [
  "pink",
  "peach",
  "butter",
  "mint",
  "sky",
  "lilac",
  "sand",
  "sage",
  "lime",
] as const;
export type SapilPastel = (typeof SAPIL_PASTELS)[number];

/** A pastel name, or any CSS colour (e.g. "var(--sapil-p-mint)", "#fff"). */
export type SapilTint = SapilPastel | (string & {});

export function tintValue(tint: SapilTint): string {
  return (SAPIL_PASTELS as readonly string[]).includes(tint)
    ? `var(--sapil-p-${tint})`
    : tint;
}

/** Inline style that sets a CSS custom property (e.g. --c, --tile) from a tint. */
export function tintStyle(
  name: `--${string}`,
  tint: SapilTint | undefined,
  style?: CSSProperties,
): CSSProperties | undefined {
  if (!tint) return style;
  return { ...style, [name]: tintValue(tint) } as CSSProperties;
}

/**
 * Link renderer. Components render a plain <a> by default; pages pass next/link
 * (or a locale-aware link) so the kit stays framework-agnostic.
 */
export type SapilLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  children?: ReactNode;
};
export type SapilLinkComponent = ComponentType<SapilLinkProps>;

export function DefaultLink(props: SapilLinkProps) {
  return <a {...props} />;
}

/* icons used across the kit (v9 inline SVGs) */
export function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
export function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}
export function CheckIcon({ strokeWidth = 2.6 }: { strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}
export function ChevronIcon({ dir = "down" }: { dir?: "down" | "left" | "right" }) {
  // Left and right: Swiss Arabian's landing chevrons (owner 2027-01-02), one shape on every arrow of the site.
  const d = dir === "left" ? "M15 5l-7 7 7 7" : dir === "right" ? "M9 5l7 7-7 7" : "m7 10 5 5 5-5";
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={dir === "down" ? 1.8 : 1.4} aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
