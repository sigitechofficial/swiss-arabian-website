import { titleWords } from "@/lib/i18n/wordCase";

/**
 * How the shop read a search, and what it suggests while a shopper types (SEARCH-ENT). The server
 * decides everything here (matching, corrections, synonyms, what a query names); the website only
 * shows it.
 */

/** A collection, scent family or note a search names. */
export type SearchNamed = {
  kind: "collection" | "family" | "note";
  /** Collection slug, family code or note key. */
  key: string;
  label: string;
  productCount: number;
  /** The shop's note filter code (`featuredNote`), when the note is one. */
  filterCode: string | null;
};

export type SearchReading = {
  /** The words as read. */
  query: string;
  /** The query with a typing mistake corrected, when the products were found by the correction. */
  correctedQuery: string | null;
  /** No product held every word: those with most of them are listed. */
  relaxed: boolean;
  /** The words no listed product holds (relaxed answers). */
  unmatchedWords: string[];
  /** Collections, families and notes the query names. */
  named: SearchNamed[];
  /** Nothing found: the scent families and collections to look at instead. */
  explore: SearchNamed[];
};

export type SearchCompletion = { query: string; count: number };

/** The "Shop by" chips' order: a family before a collection before a note. */
const SHOP_BY_ORDER: Record<SearchNamed["kind"], number> = { family: 0, collection: 1, note: 2 };
/** At most this many "Shop by" chips (one line, two at most). */
export const SHOP_BY_LIMIT = 6;

/**
 * The live search's one "Shop by" row (owner 2026-12-31): families, then collections, then notes,
 * each shown name once. A family and a note named alike ("Oud") are one chip to the family (the
 * richer page); a collection named as a family loses to the family too.
 */
export function shopByNamed(items: readonly SearchNamed[], limit = SHOP_BY_LIMIT): SearchNamed[] {
  const byName = new Map<string, { item: SearchNamed; at: number }>();
  items.forEach((item, at) => {
    const name = item.label.normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ").trim();
    const known = byName.get(name);
    if (!known || SHOP_BY_ORDER[item.kind] < SHOP_BY_ORDER[known.item.kind]) byName.set(name, { item, at: known?.at ?? at });
  });
  return [...byName.values()]
    .sort((a, b) => SHOP_BY_ORDER[a.item.kind] - SHOP_BY_ORDER[b.item.kind] || a.at - b.at)
    .slice(0, limit)
    .map((entry) => entry.item);
}

/** Named places of one kind, under one small label ("Scent families", "Collections", "Notes"). */
export type SearchNamedGroup = { kind: SearchNamed["kind"]; items: SearchNamed[] };

/**
 * Named places grouped by kind, the kinds in the order they first come (the best match's kind
 * first), each place in its order. The kind is said once per group, never on every chip, and a word
 * naming a family and a note ("Woody") is shown under each group (owner 2026-12-31).
 */
export function groupSearchNamed(items: readonly SearchNamed[]): SearchNamedGroup[] {
  const groups: SearchNamedGroup[] = [];
  for (const item of items) {
    const group = groups.find((g) => g.kind === item.kind);
    if (group) group.items.push(item);
    else groups.push({ kind: item.kind, items: [item] });
  }
  return groups;
}

const KINDS = new Set(["collection", "family", "note"]);

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function words(value: unknown): string[] {
  return Array.isArray(value) ? value.map(text).filter(Boolean) : [];
}

export function parseSearchNamed(value: unknown): SearchNamed[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw): SearchNamed[] => {
    const row = (raw ?? {}) as Record<string, unknown>;
    const kind = text(row.kind);
    const key = text(row.key);
    const label = text(row.label);
    if (!KINDS.has(kind) || !key || !label) return [];
    return [
      {
        kind: kind as SearchNamed["kind"],
        key,
        // Names typed all in capitals in the admin ("HERITAGE COLLECTION") are shown as the site shows
        // every name (`titleWords`, as product names and collection titles): every surface, both brands.
        label: titleWords(label),
        productCount: Math.max(0, Number(row.productCount) || 0),
        filterCode: text(row.filterCode) || null,
      },
    ];
  });
}

/** The server's reading of a search; null when it sent none (an older server). */
export function parseSearchReading(value: unknown): SearchReading | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  return {
    query: text(row.query),
    correctedQuery: text(row.correctedQuery) || null,
    relaxed: row.relaxed === true,
    unmatchedWords: words(row.unmatchedWords),
    named: parseSearchNamed(row.named),
    explore: parseSearchNamed(row.explore),
  };
}

export function parseSearchCompletions(value: unknown): SearchCompletion[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw): SearchCompletion[] => {
    const row = (raw ?? {}) as Record<string, unknown>;
    const query = text(row.query);
    const count = Number(row.count) || 0;
    return query && count > 0 ? [{ query, count }] : [];
  });
}

/**
 * Where a named collection, family or note opens: the collection's page; the products of a family
 * or of a note the filter knows; else the search for the note.
 */
export function searchNamedHref(named: SearchNamed): string {
  if (named.kind === "collection") return `/collections/${encodeURIComponent(named.key)}`;
  if (named.kind === "family") return `/products?fragranceFamily=${encodeURIComponent(named.key)}`;
  if (named.filterCode) return `/products?featuredNote=${encodeURIComponent(named.filterCode)}`;
  return `/search?q=${encodeURIComponent(named.label)}`;
}
