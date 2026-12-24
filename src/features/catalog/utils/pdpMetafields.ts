import { localeScript } from "@/lib/i18n/locales";
import type { PdpNoteRow, StorefrontPdpMetafields } from "../types/pdpMetafields";

function text(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/**
 * The text fields the product page draws in layouts of their own (notes pyramid, notes heading and
 * text, family, size, perfumer). Every other website-visible field is listed under "More details"
 * from the typed `metafields` list (`storefrontMetafields.ts`), never read here by key.
 */
export const PDP_TEXT_LAYOUT_KEYS = [
  "top_note",
  "middle_note",
  "base_note",
  "fragrance_family_text",
  "fragrance_notes",
  "size",
  "ingredient_heading",
  "perfumer",
] as const satisfies readonly (keyof StorefrontPdpMetafields)[];

/** The dedicated-layout text fields from the answer's `pdpMetafields` map; the map's other keys are ignored. */
export function pickPdpMetafields(
  raw: unknown,
): StorefrontPdpMetafields | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const src = raw as Record<string, unknown>;
  const out: StorefrontPdpMetafields = {};
  for (const key of PDP_TEXT_LAYOUT_KEYS) {
    const value = src[key];
    if (typeof value === "string" && value.trim()) out[key] = value.trim();
  }
  // Some imported products carry a yes/no flag in `size` ("true"), not a size:
  // never show that under the product name (gap 9).
  if (out.size && /^(true|false)$/i.test(out.size)) delete out.size;
  return Object.keys(out).length ? out : undefined;
}

/** Pyramid rows only when a note string exists. Never invent names. */
export function pyramidFromMetafields(
  metafields: StorefrontPdpMetafields | null | undefined,
): PdpNoteRow[] {
  if (!metafields) return [];
  const rows: PdpNoteRow[] = [];
  const top = text(metafields.top_note);
  const heart = text(metafields.middle_note);
  const base = text(metafields.base_note);
  if (top) rows.push({ level: "Top", names: top });
  if (heart) rows.push({ level: "Heart", names: heart });
  if (base) rows.push({ level: "Base", names: base });
  return rows;
}

/**
 * The product's notes text, unless it only lists the pyramid's notes again (imported products
 * carry "Top Note: … Base Note: …" there): the rows above already say it.
 */
export function notesBlurb(
  metafields: StorefrontPdpMetafields | null | undefined,
): string | undefined {
  const blurb = text(metafields?.fragrance_notes);
  if (!blurb) return undefined;
  const rows = pyramidFromMetafields(metafields);
  const plain = (value: string) => value.toLowerCase().replace(/\s+/g, " ");
  const repeats = rows.length > 0 && rows.every((row) => plain(blurb).includes(plain(row.names)));
  return repeats ? undefined : blurb;
}

export function familyChips(
  metafields: StorefrontPdpMetafields | null | undefined,
): string[] {
  const family = text(metafields?.fragrance_family_text);
  if (!family) return [];
  return family
    .split(/[,/|]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 6);
}

/** Named notes in a pyramid layer. "Pink pepper, Cumin" is two notes. */
export function noteNames(value: string | null | undefined): string[] {
  const raw = text(value);
  if (!raw) return [];
  return raw
    .split(/[,،/|·•]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * One chip from the top, heart, and base layers.
 * A missing layer is skipped. If the first name in a layer was already used, the next name in that layer is used.
 */
export function pyramidNoteChips(
  metafields: StorefrontPdpMetafields | null | undefined,
): string[] {
  const chosen: string[] = [];
  const seen = new Set<string>();
  for (const layer of [
    metafields?.top_note,
    metafields?.middle_note,
    metafields?.base_note,
  ]) {
    const name = noteNames(layer).find((part) => !seen.has(part.toLowerCase()));
    if (!name) continue;
    seen.add(name.toLowerCase());
    chosen.push(name);
  }
  return chosen;
}

/**
 * The notes chips under a product's name: a note from each pyramid layer, else its fragrance
 * family, else none. Never the product's subtitle: that is a brand name (an imported store
 * name such as "Swiss Arabian UAE"), a collection or a SKU, not a note (UAE-G209).
 */
export function buyBoxNoteChips(
  metafields: StorefrontPdpMetafields | null | undefined,
): string[] {
  const pyramid = pyramidNoteChips(metafields);
  return pyramid.length ? pyramid : familyChips(metafields);
}

/**
 * The product's own heading for its notes, else `fallback` (the page's word for "Notes"). On a page
 * whose language has its own script (Arabic), a heading with none of that script is the English
 * value shown for want of a translation (an imported "Notes"): the page's own word reads instead.
 */
export function notesSectionTitle(
  metafields: StorefrontPdpMetafields | null | undefined,
  fallback: string,
  locale?: string | null,
): string {
  const heading = text(metafields?.ingredient_heading);
  if (!heading) return fallback;
  return writtenForLocale(heading, locale) ? heading : fallback;
}

/** False when the locale writes in a script other than Latin and `value` has no letter of it. */
function writtenForLocale(value: string, locale: string | null | undefined): boolean {
  const script = localeScript(locale);
  if (!script || script === "Latn") return true;
  try {
    return new RegExp(`\\p{Script=${script}}`, "u").test(value);
  } catch {
    return true;
  }
}
