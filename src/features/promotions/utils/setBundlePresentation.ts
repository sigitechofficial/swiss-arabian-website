import type { PromotionOffer, PromotionSnapshotV1, SetBundleLineFact, SetBundleProgress } from "../types/promotions";

function asProgress(value: unknown): SetBundleProgress | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as SetBundleProgress;
}

function pushNote(notes: string[], message: string | null | undefined) {
  const text = message?.trim();
  if (text && !notes.includes(text)) notes.push(text);
}

/** Sentences the server already wrote. A completed set is shown only after that discount survived. */
export function setBundleNotes(
  offers: PromotionOffer[] | undefined,
  snapshot: PromotionSnapshotV1 | null | undefined,
): string[] {
  const notes: string[] = [];
  for (const offer of offers ?? []) {
    if (!offer.setBundle?.message) continue;
    if (offer.applied || offer.setBundle.completedSets === 0) pushNote(notes, offer.setBundle.message);
  }
  for (const applied of snapshot?.applied ?? []) {
    pushNote(notes, asProgress(applied.metadata?.setBundle)?.message);
  }
  return notes;
}

type BundleRow = NonNullable<SetBundleProgress["lines"]>[number];

function rowLabel(
  rows: BundleRow[] | undefined,
  line: { cartItemId?: string | null; sku?: string | null },
): string | null {
  for (const row of rows ?? []) {
    const label = row.label?.trim();
    if (!label) continue;
    if (line.cartItemId && row.ref && row.ref === line.cartItemId) return label;
    if (!line.cartItemId && line.sku && row.sku && row.sku === line.sku) return label;
  }
  return null;
}

/**
 * Badge for a cart line. A line the priced quote placed inside a surviving set wins.
 * With `offers`, a line counted toward a set that still misses a slot is badged too.
 */
export function setBundleLineLabel(
  snapshot: PromotionSnapshotV1 | null | undefined,
  line: { cartItemId?: string | null; sku?: string | null },
  offers?: PromotionOffer[] | null,
): string | null {
  for (const applied of snapshot?.applied ?? []) {
    const label = rowLabel(asProgress(applied.metadata?.setBundle)?.lines, line);
    if (label) return label;
  }
  if (!offers) return null;
  for (const applied of snapshot?.applied ?? []) {
    const label = rowLabel(asProgress(applied.metadata?.setBundle)?.pendingLines, line);
    if (label) return label;
  }
  for (const offer of offers) {
    const label = rowLabel(offer.setBundle?.pendingLines, line);
    if (label) return label;
  }
  return null;
}

/** Complete sets the priced quote kept, across every applied set-bundle campaign. */
export function completedBundleSets(snapshot: PromotionSnapshotV1 | null | undefined): number {
  let total = 0;
  for (const applied of snapshot?.applied ?? []) {
    total += asProgress(applied.metadata?.setBundle)?.completedSets ?? 0;
  }
  return total;
}

/** Lines the quote placed in a surviving set first, then the rest — each group keeps its bag order. */
export function bundleLinesFirst<T extends { cartItemId?: string | null; sku?: string | null }>(
  lines: T[],
  ...snapshots: Array<PromotionSnapshotV1 | null | undefined>
): T[] {
  const inBundle = (line: T) => snapshots.some((snapshot) => setBundleLineLabel(snapshot, line) != null);
  return [...lines.filter(inBundle), ...lines.filter((line) => !inBundle(line))];
}

/** A bag line's bundle pill, as facts for the shopper's words (QA-122). */
export type BundleLinePill =
  | { kind: "part"; percentOff: string }
  | { kind: "partSetPrice"; amount: string; currency: string }
  | { kind: "pending"; stillNeeded: number; missing: string | null }
  | { kind: "text"; text: string };

function rowFor(
  rows: BundleRow[] | undefined,
  line: { cartItemId?: string | null; sku?: string | null },
): BundleRow | null {
  for (const row of rows ?? []) {
    if (line.cartItemId && row.ref && row.ref === line.cartItemId) return row;
    if (!line.cartItemId && line.sku && row.sku && row.sku === line.sku) return row;
  }
  return null;
}

/** The first group a set still misses, in the page language (else its English name). */
function missingGroupName(progress: SetBundleProgress | null | undefined, language: string): string | null {
  const first = progress?.progress?.missing?.find((row) => (row.remaining ?? 0) > 0);
  if (!first) return null;
  const base = language.trim().toLowerCase().split("-")[0] ?? "";
  return first.slotNameTranslations?.[base]?.trim() || first.slotName?.trim() || null;
}

function pillOf(row: BundleRow, fact: SetBundleLineFact | null | undefined, progress: SetBundleProgress | null, language: string): BundleLinePill | null {
  if (fact?.kind === "BUNDLE_PART") return { kind: "part", percentOff: fact.percentOff };
  if (fact?.kind === "BUNDLE_PART_SET_PRICE") return { kind: "partSetPrice", amount: fact.setPrice.amount, currency: fact.setPrice.currency };
  if (fact?.kind === "BUNDLE_ITEM_PENDING") {
    return { kind: "pending", stillNeeded: fact.stillNeeded, missing: missingGroupName(progress, language) };
  }
  // An older quote without facts: its text, as before.
  const text = row.label?.trim();
  return text ? { kind: "text", text } : null;
}

/**
 * The applied bundle offers a line is part of. The line's bundle pill already says it is in the
 * bundle and what it saves, so its offer tags leave these out: one tag per offer per line
 * (QA-132, both brands).
 */
export function bundleOfferCodesFor(
  snapshot: PromotionSnapshotV1 | null | undefined,
  line: { cartItemId?: string | null; sku?: string | null },
): string[] {
  const codes: string[] = [];
  for (const applied of snapshot?.applied ?? []) {
    if (applied.code && rowFor(asProgress(applied.metadata?.setBundle)?.lines, line)) codes.push(applied.code);
  }
  return codes;
}

/**
 * One pill for a bag line in a bundle, in the shopper's language (QA-122): "Part of a bundle · 15% off"
 * or, while a group is still missing, "Bundle · add 1 Hair mist". It was two pills of the server's
 * English team text ("Bundle item" / "Add 1 more"), the second stretched across the row.
 */
export function setBundleLinePill(
  snapshot: PromotionSnapshotV1 | null | undefined,
  line: { cartItemId?: string | null; sku?: string | null },
  offers: PromotionOffer[] | null | undefined,
  language: string,
): BundleLinePill | null {
  for (const applied of snapshot?.applied ?? []) {
    const progress = asProgress(applied.metadata?.setBundle);
    const row = rowFor(progress?.lines, line);
    if (row) return pillOf(row, row.labelFact, progress, language);
  }
  if (!offers) return null;
  for (const applied of snapshot?.applied ?? []) {
    const progress = asProgress(applied.metadata?.setBundle);
    const row = rowFor(progress?.pendingLines, line);
    if (row) return pillOf(row, row.labelFact, progress, language);
  }
  for (const offer of offers) {
    const row = rowFor(offer.setBundle?.pendingLines, line);
    if (row) return pillOf(row, row.labelFact, offer.setBundle ?? null, language);
  }
  return null;
}
