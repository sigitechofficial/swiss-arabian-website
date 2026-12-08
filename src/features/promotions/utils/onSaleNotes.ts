import type { Translator } from "@/lib/i18n/messages";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import type { PromotionOffer, PromotionSnapshotV1 } from "../types/promotions";

/**
 * Contract C9 (gaps 11, 47, 22): how many bag lines an offer skipped because they are already on
 * sale. The contract names `excludedOnSaleLines`; it is read on the row itself, its `metadata`,
 * `rejected`, `qualification` or `notes`. Older servers send none.
 */
const FACT = "excludedOnSaleLines";

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function skippedLines(row: unknown): number {
  const item = record(row);
  if (!item) return 0;
  for (const source of [item, record(item.metadata), record(item.rejected), record(item.qualification), record(item.notes)]) {
    const raw = source?.[FACT];
    const count = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : Number.NaN;
    if (Number.isFinite(count) && count > 0) return count;
  }
  return 0;
}

/**
 * "Items already on sale don't count for Buy 3 Get 15% Off." once per offer that skipped
 * on-sale lines, named as the bag names it (its title, else its label or code). None otherwise.
 */
export function onSaleNotes(
  input: { snapshot?: PromotionSnapshotV1 | null; offers?: PromotionOffer[] | null },
  t: Translator = pageTranslator(),
): string[] {
  const names = new Map<string, string>();
  for (const offer of input.offers ?? []) {
    const name = text(offer.title) ?? text(offer.label);
    if (!name) continue;
    for (const code of [offer.code, offer.campaignCode]) {
      const key = text(code)?.toUpperCase();
      if (key) names.set(key, name);
    }
  }
  const nameOf = (row: { code?: unknown; campaignCode?: unknown; title?: unknown; label?: unknown }) => {
    const code = text(row.code) ?? text(row.campaignCode);
    return text(row.title) ?? (code ? names.get(code.toUpperCase()) : undefined) ?? text(row.label) ?? code;
  };
  const rows: Array<Record<string, unknown>> = [
    ...(input.offers ?? []),
    ...(input.snapshot?.applied ?? []),
    ...(input.snapshot?.rejected ?? []),
  ].flatMap((row) => {
    const item = record(row);
    return item ? [item] : [];
  });
  const notes: string[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    if (!skippedLines(row)) continue;
    const offer = nameOf(row);
    if (!offer) continue;
    const note = t("promotions.onSale.notCounted", { offer });
    if (seen.has(note)) continue;
    seen.add(note);
    notes.push(note);
  }
  return notes;
}
