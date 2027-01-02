/**
 * The v2 pages' colours for one bottle, from the one colour the admin keeps for it (Catalog → product → tile
 * colour card, "Bottle colour"; owner 2027-01-02: colours come from the admin, the design's own colours only
 * stand in while a product has none).
 *
 * - `pastel`: a light wash of the colour, for the landing's light sections (launches, the Scent Society,
 *   collection panels, the story's chips), as the design's own pastels are.
 * - `room`: the colour sunk almost to black, for the dark rooms of the collection pages and the Society page.
 * - `accent`: a lighter, brighter shade for words, lines and the glow in those rooms.
 * - `deep`: the colour a little darker, the Society scene's second colour (its floor and gradient).
 */
export type BottleTones = { pastel: string; room: string; accent: string; deep: string };

const HEX = /^#([0-9a-f]{6})$/i;

export function bottleTones(hex: string | null | undefined): BottleTones | null {
  const m = HEX.exec((hex ?? "").trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const mix = (to: number, w: number) => rgb.map((c) => Math.round(c * (1 - w) + to * w));
  const toHex = (c: number[]) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  return {
    pastel: toHex(mix(255, 0.65)),
    room: toHex(mix(10, 0.84)),
    accent: toHex(mix(255, 0.32)),
    deep: toHex(mix(0, 0.35)),
  };
}

/**
 * The bottle colours entered in the admin on 2 Jan 2027, each worked back from the design's own colours (design
 * slug → colour). While a product still holds its seeded colour the pages keep the design's hand-picked colours
 * (they are not all derivable from one bottle colour: the Scent Society's rooms were chosen one by one); once
 * someone changes the colour in the admin, the admin's colour leads (owner 2027-01-02).
 */
export const DESIGN_SEEDED_COLOURS: Readonly<Record<string, string>> = {
  "musk-to-dawn": "#efb0b3",
  "the-amber-effect": "#e36a00",
  "bleu-vetiver": "#4d88e9",
  "very-vanilla": "#e3a25a",
  "berry-crush": "#00c3da",
  "ma-cherie-cherry": "#ff0054",
  "pina-colada": "#f3b401",
  "strawberry-daiquiri": "#ff0c00",
  "solid-legacy": "#549062",
  "chichi-fantasy": "#db427e",
};

/** The admin's colour for a design bottle when someone has set their own; null while it is still the seeded one. */
export function ownBottleColour(designSlug: string, hex: string | null | undefined): string | null {
  const v = (hex ?? "").trim().toLowerCase();
  if (!v) return null;
  return DESIGN_SEEDED_COLOURS[designSlug] === v ? null : v;
}
