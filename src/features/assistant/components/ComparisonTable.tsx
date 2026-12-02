"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { AssistantComparison } from "../types";

type Row = { label: string; values: [string | null, string | null] };

const same = (a: string | null, b: string | null) =>
  (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

/**
 * Two products side by side (G72), drawn under their two cards so each column sits under its product: one
 * row per fact, the label above the two values. A fact both share is written once across both columns, so
 * what differs stands out. Only the catalogue's own facts; a fact neither product has is left out.
 */
export function ComparisonTable({ comparison }: { comparison: AssistantComparison }) {
  const copy = useShopCopy();
  const [a, b] = comparison.products;
  const stock = (inStock: boolean | null) =>
    inStock === null ? null : inStock ? copy("assistant.inStock") : copy("assistant.outOfStock");
  const rows: Row[] = [
    { label: copy("product.size"), values: [a.size, b.size] },
    { label: copy("product.topNotes"), values: [a.topNotes, b.topNotes] },
    { label: copy("product.heartNotes"), values: [a.heartNotes, b.heartNotes] },
    { label: copy("product.baseNotes"), values: [a.baseNotes, b.baseNotes] },
    { label: copy("product.fragranceFamily"), values: [a.family, b.family] },
    { label: copy("assistant.availability"), values: [stock(a.inStock), stock(b.inStock)] },
  ];
  const shown = rows.filter((row) => row.values[0] || row.values[1]);
  if (shown.length === 0) return null;
  return (
    <div
      role="table"
      aria-label={copy("assistant.comparisonLabel", { first: a.name, second: b.name })}
      data-assistant-comparison
      className="overflow-hidden rounded-2xl border border-black/[0.07] bg-white text-[12px] text-sa-primary"
    >
      {shown.map((row, index) => {
        const both = same(row.values[0], row.values[1]);
        return (
          <div
            key={row.label}
            role="row"
            data-differs={both ? undefined : ""}
            className={`px-3 py-2 ${index > 0 ? "border-t border-black/[0.06]" : ""} ${both ? "" : "bg-[#faf7f2]"}`}
          >
            <div role="rowheader" className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide opacity-55">
              {row.label}
            </div>
            {both ? (
              <div role="cell" dir="auto" className="text-center leading-snug">
                {row.values[0]}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {row.values.map((value, i) => (
                  <div key={i} role="cell" dir="auto" className="leading-snug">
                    {value ?? <span className="opacity-40">–</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
