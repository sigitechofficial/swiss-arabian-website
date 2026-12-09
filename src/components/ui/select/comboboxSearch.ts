/**
 * How the search box of a dropdown finds and orders options (UAE-G671).
 *
 * An option is found by its label and its keywords (for a country: the code, nationality
 * words, short forms such as "UAE" / "KSA" / "UK", other scripts; the backend sends them).
 * Text is compared folded: no case, no accents, one form per Arabic letter, no Arabic article.
 *
 * Order, best first (ties keep the list's own order, so a suggested group stays on top):
 *   1. EXACT: what was typed is a whole keyword or the whole label ("uk", "Indian", "هندي");
 *   2. PREFIX: the label or a keyword starts with it, or every typed word starts a word of them;
 *   3. CONTAINS: it is inside the label or a keyword (3 letters or more);
 *   4. CLOSE: only when nothing above matched, a spelling one typo away (two for 9+ letters,
 *      5 letters at least), the same rule as the backend's old-answer matcher ("pakistni").
 */

export type SearchableOption = { label: string; keywords?: readonly string[] };

export type ComboboxMatchTier = "EXACT" | "PREFIX" | "CONTAINS" | "CLOSE";

const TIER_ORDER: Record<ComboboxMatchTier, number> = { EXACT: 0, PREFIX: 1, CONTAINS: 2, CLOSE: 3 };

/** Lower case, no accents or Arabic marks, one form per Arabic letter (as the backend matcher). */
export function foldSearchText(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/\u0640/g, "") // tatweel
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627") // alef forms → alef
    .replace(/\u0649/g, "\u064A") // alef maksura → yeh
    .replace(/\u06CC/g, "\u064A") // Persian yeh → yeh
    .replace(/\u06A9/g, "\u0643") // Persian kaf → kaf
    .replace(/\u0629/g, "\u0647") // teh marbuta → heh
    .toLocaleLowerCase();
}

/** The words of a text, folded; an Arabic word loses its article ("الهند" → "هند"). */
export function searchWords(text: string): string[] {
  return foldSearchText(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((word) => (word.startsWith("\u0627\u0644") && word.length > 3 ? word.slice(2) : word));
}

/** The text as one key: its words joined ("U.A.E." → "uae", "الإمارات" → "امارات"). */
export function searchKey(text: string): string {
  return searchWords(text).join("");
}

type Prepared = { keys: string[]; words: string[] };

function prepare(option: SearchableOption): Prepared {
  const texts = [option.label, ...(option.keywords ?? [])];
  return {
    keys: texts.map(searchKey).filter(Boolean),
    words: texts.flatMap(searchWords),
  };
}

/** Edit distance with swaps of neighbours (optimal string alignment), stopping above `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const rows: number[][] = [];
  for (let i = 0; i <= a.length; i++) {
    rows.push(new Array<number>(b.length + 1).fill(0));
    rows[i]![0] = i;
  }
  for (let j = 0; j <= b.length; j++) rows[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    let best = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(rows[i - 1]![j]! + 1, rows[i]![j - 1]! + 1, rows[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, rows[i - 2]![j - 2]! + 1);
      }
      rows[i]![j] = v;
      best = Math.min(best, v);
    }
    if (best > max) return max + 1;
  }
  return rows[a.length]![b.length]!;
}

/** The tier an option is found in, or null; CLOSE is judged separately (see rank). */
function directTier(prepared: Prepared, typedKey: string, typedWords: string[]): ComboboxMatchTier | null {
  if (prepared.keys.includes(typedKey)) return "EXACT";
  if (prepared.keys.some((key) => key.startsWith(typedKey))) return "PREFIX";
  if (typedWords.every((word) => prepared.words.some((part) => part.startsWith(word)))) return "PREFIX";
  if (typedKey.length >= 3 && prepared.keys.some((key) => key.includes(typedKey))) return "CONTAINS";
  return null;
}

/** Most typos allowed for a typed key, the backend matcher's rule; 0 = too short to guess. */
function typoAllowance(typedKey: string): number {
  if (typedKey.length < 5) return 0;
  return typedKey.length >= 9 ? 2 : 1;
}

/**
 * The options a search finds, best first, each with how it was found. An empty search keeps
 * every option in the list's order.
 */
export function rankComboboxOptions<T extends SearchableOption>(
  options: readonly T[],
  query: string,
): Array<{ option: T; tier: ComboboxMatchTier | null }> {
  const typedWords = searchWords(query);
  const typedKey = typedWords.join("");
  if (!typedKey) return options.map((option) => ({ option, tier: null }));
  const prepared = options.map(prepare);
  const found: Array<{ option: T; tier: ComboboxMatchTier; index: number; distance: number }> = [];
  options.forEach((option, index) => {
    const tier = directTier(prepared[index]!, typedKey, typedWords);
    if (tier) found.push({ option, tier, index, distance: 0 });
  });
  if (found.length === 0) {
    const max = typoAllowance(typedKey);
    if (max > 0) {
      options.forEach((option, index) => {
        const { keys, words } = prepared[index]!;
        const distance = Math.min(...[...keys, ...words].map((candidate) => editDistance(typedKey, candidate, max)));
        if (distance <= max) found.push({ option, tier: "CLOSE", index, distance });
      });
    }
  }
  found.sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier] || a.distance - b.distance || a.index - b.index);
  return found.map(({ option, tier }) => ({ option, tier }));
}
