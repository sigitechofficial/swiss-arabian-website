/**
 * What tells the bottles of one fragrance apart (UAE-G168): their sizes
 * ("CPO 9 ML", "EDP 95 ML"). Bottles that share a size (or have none) are told
 * apart by what differs in their names: "Jannet El Firdaus (W)" and "(R2B)",
 * both CPO 9 ML, read "(W) · CPO 9 ML" and "(R2B) · CPO 9 ML". Null when they
 * still cannot be told apart: no chooser is shown then.
 */
export function bottleLabels(
  bottles: ReadonlyArray<{ title: string; size: string | null }>,
): string[] | null {
  const distinct = (labels: Array<string | null>): labels is string[] =>
    labels.every(Boolean) && new Set(labels).size === labels.length;
  const sizes = bottles.map((bottle) => bottle.size);
  if (distinct(sizes)) return sizes;
  const words = bottles.map((bottle) => bottle.title.trim().split(/\s+/));
  let common = 0;
  while (
    words.every(
      (w) =>
        w.length > common &&
        w[common].toLowerCase() === words[0][common].toLowerCase(),
    )
  ) {
    common += 1;
  }
  const labels = bottles.map((bottle, i) => {
    const own = words[i].slice(common).join(" ") || bottle.title.trim();
    return bottle.size ? `${own} · ${bottle.size}` : own;
  });
  return distinct(labels) ? labels : null;
}

/**
 * A bottle's label at a card's width, written one way: "EDP - 75 ML" and "EDP-75ML" read "EDP 75ML",
 * "Extrait De Parfum - 50ML" "Extrait 50ML", "'- 12ML" (no type) "12ML".
 */
export function shortBottleLabel(label: string): string {
  const short = label
    .replace(/^[^\p{L}\p{N}(]+/u, "")
    .replace(/\b(extrait)\s+de\s+parfum\b/i, "$1")
    .replace(/\s+[-–]\s+/g, " ")
    .replace(/(\p{L})[-–](?=\d)/gu, "$1 ")
    .replace(/(\d)\s+(?=(?:ml|grm|gm|g)\b)/gi, "$1")
    .trim();
  return short || label;
}
