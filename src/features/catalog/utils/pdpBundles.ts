import { parseMoney } from "@/lib/format/money";
import type { ProductSet, ProductSetPiece } from "../types/pdpBundles";
import { resolveCatalogImageUrl } from "./resolveCatalogImageUrl";

const STATUSES = new Set<ProductSet["valueStatus"]>(["SAVING", "NO_SAVING", "UNKNOWN"]);

function text(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function piece(raw: unknown): ProductSetPiece | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const variantId = text(row.variantId);
  const quantity = typeof row.quantity === "number" ? Math.trunc(row.quantity) : NaN;
  if (!variantId || !Number.isFinite(quantity) || quantity < 1) return null;
  const card = row.product && typeof row.product === "object" ? (row.product as Record<string, unknown>) : null;
  const name = card ? text(card.name) : null;
  return {
    variantId,
    quantity,
    unitPrice: parseMoney(row.unitPrice),
    // A piece the market shows always comes with its card; without a name there is nothing to show.
    product: card && name && row.isShown === true
      ? { name, slug: text(card.slug), imageUrl: resolveCatalogImageUrl(text(card.image)) ?? null }
      : null,
  };
}

/**
 * The product detail's `bundles[]` (one per set variant on the page). A saving is kept only when the
 * backend says SAVING with a positive saving, so the page never claims a value it did not compute.
 */
export function parseProductSets(raw: unknown): ProductSet[] {
  if (!Array.isArray(raw)) return [];
  const out: ProductSet[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const variantId = text(row.bundleVariantId);
    const currency = text(row.currencyCode);
    const status = text(row.valueStatus) as ProductSet["valueStatus"] | null;
    if (!variantId || !currency || !status || !STATUSES.has(status)) continue;
    const pieces = (Array.isArray(row.components) ? row.components : [])
      .map(piece)
      .filter((p): p is ProductSetPiece => p !== null);
    if (!pieces.length) continue;
    const saving = parseMoney(row.saving);
    const componentsTotal = parseMoney(row.componentsTotal);
    const percent = typeof row.savingPercent === "number" ? Math.trunc(row.savingPercent) : null;
    const saves = status === "SAVING" && saving != null && saving > 0 && componentsTotal != null;
    out.push({
      variantId,
      valueStatus: saves ? "SAVING" : status === "SAVING" ? "UNKNOWN" : status,
      currency,
      componentsTotal: status === "UNKNOWN" ? null : componentsTotal,
      saving: saves ? saving : null,
      savingPercent: saves ? percent : null,
      pieces,
    });
  }
  return out;
}

/** The contents of the set variant the page shows (else the first set). */
export function setForVariant(sets: ProductSet[] | undefined, variantId: string | null | undefined): ProductSet | null {
  if (!sets?.length) return null;
  return sets.find((set) => set.variantId === variantId) ?? sets[0];
}
