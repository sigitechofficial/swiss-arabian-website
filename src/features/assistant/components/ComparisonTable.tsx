"use client";

import { useAssistantCopy } from "@/features/assistant/assistantCopy";
import { formatMoney } from "@/lib/format/money";
import type { AssistantComparedProduct, AssistantComparison } from "../types";

type Cell = string | null;
type Row = {
  key: string;
  label: string;
  values: [Cell, Cell];
  /** Draws the cell itself (a price with its old price, an offer pill); the text is the fallback. */
  render?: (product: AssistantComparedProduct, index: 0 | 1) => React.ReactNode;
  /** The column that wins this row (the lower price), if any. */
  best?: 0 | 1 | null;
  clamp?: boolean;
};

const same = (a: string | null, b: string | null) =>
  (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

/** Text without markup (a description can carry HTML tags). */
const plain = (text: string | null | undefined): string | null =>
  (text ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim() || null;

/** What the shopper pays today for a compared product: the offer price when it has one. */
const paying = (p: AssistantComparedProduct) => p.salePrice ?? p.price;

/**
 * Two products side by side (G72), drawn under their two cards so each column sits under its product. A short
 * "what stands out" line first (the cheaper one, an out-of-stock one), then one row per fact: price (with the
 * offer taken off), the offer, what the product holds, size, notes, family. A fact both share is written once
 * across both columns, so what differs stands out; the cheaper price is marked. Only the catalogue's own facts;
 * a fact neither product has is left out.
 */
export function ComparisonTable({
  comparison,
}: {
  comparison: AssistantComparison;
}) {
  const copy = useAssistantCopy();
  const [a, b] = comparison.products;
  const money = (p: AssistantComparedProduct, amount: number | null) =>
    amount !== null && p.currency ? formatMoney(amount, p.currency) : null;

  const pa = paying(a);
  const pb = paying(b);
  const priceText = (p: AssistantComparedProduct) => money(p, paying(p));
  const rows: Row[] = [
    {
      key: "price",
      label: copy("catalog.filters.price"),
      values: [priceText(a), priceText(b)],
      best: pa !== null && pb !== null && pa !== pb ? (pa < pb ? 0 : 1) : null,
      render: (p) => (
        <span
          className="inline-flex flex-wrap items-baseline gap-x-1.5"
          dir="ltr"
        >
          <span className="font-semibold">{priceText(p)}</span>
          {p.salePrice !== null &&
          p.salePrice !== undefined &&
          p.price !== null ? (
            <s className="text-black/45">{money(p, p.price)}</s>
          ) : null}
        </span>
      ),
    },
    {
      key: "offer",
      label: copy("promotions.applied.offer"),
      values: [a.offerBadge ?? null, b.offerBadge ?? null],
      render: (p) =>
        p.offerBadge ? (
          <span className="inline-flex rounded-full bg-brand-strong/90 px-2 py-0.5 text-xs font-semibold text-white">
            {p.offerBadge}
          </span>
        ) : null,
    },
    {
      key: "about",
      label: copy("pdp.composition.tab.details"),
      values: [plain(a.about), plain(b.about)],
      clamp: true,
    },
    {
      key: "sizes",
      label: copy("assistant.comparison.sizes"),
      values: [
        (a.sizes ?? []).join(" | ") || null,
        (b.sizes ?? []).join(" | ") || null,
      ],
      render: (p) =>
        // A product with one size lists it with its price, so the row is never half empty.
        !(p.sizes && p.sizes.length) && p.size && priceText(p) ? (
          <span dir="ltr">
            {p.size}: {priceText(p)}
          </span>
        ) : p.sizes && p.sizes.length ? (
          <ul className="m-0 list-none p-0" dir="ltr">
            {p.sizes.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null,
    },
    { key: "size", label: copy("product.size"), values: [a.size, b.size] },
    {
      key: "value",
      label: copy("assistant.comparison.value"),
      values: [a.per100 ?? null, b.per100 ?? null],
    },
    {
      key: "bestFor",
      label: copy("assistant.comparison.bestFor"),
      values: [a.bestFor ?? null, b.bestFor ?? null],
    },
    {
      key: "perfumer",
      label: copy("assistant.comparison.perfumer"),
      values: [a.perfumer ?? null, b.perfumer ?? null],
    },
    {
      key: "top",
      label: copy("product.topNotes"),
      values: [a.topNotes, b.topNotes],
    },
    {
      key: "heart",
      label: copy("product.heartNotes"),
      values: [a.heartNotes, b.heartNotes],
    },
    {
      key: "base",
      label: copy("product.baseNotes"),
      values: [a.baseNotes, b.baseNotes],
    },
    {
      key: "family",
      label: copy("product.fragranceFamily"),
      values: [a.family, b.family],
    },
  ];
  const shown = rows.filter((row) => row.values[0] || row.values[1]);
  const verdict = (comparison.verdict ?? []).filter((line) => line.trim());
  if (shown.length === 0 && verdict.length === 0) return null;
  const products = [a, b] as const;
  return (
    <div
      role="table"
      aria-label={copy("assistant.comparisonLabel", {
        first: a.name,
        second: b.name,
      })}
      data-assistant-comparison
      className="sa-assistant-text overflow-hidden rounded-2xl border border-black/[0.07] bg-white text-caption text-brand-ink"
    >
      {verdict.length > 0 ? (
        <div
          data-assistant-comparison-verdict
          className="flex items-start gap-2 bg-brand-surface px-3 py-2.5"
        >
          <svg
            aria-hidden="true"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="mt-0.5 shrink-0"
          >
            <path d="m5 12 4.5 4.5L19 7" />
          </svg>
          <div className="min-w-0">
            {verdict.map((line) => (
              <p key={line} dir="auto" className="m-0 font-medium leading-snug">
                {line}
              </p>
            ))}
          </div>
        </div>
      ) : null}
      {shown.length > 0 ? (
        <div
          role="row"
          className="grid grid-cols-2 gap-3 border-t border-black/[0.06] px-3 py-2"
        >
          {products.map((p) => (
            <div
              key={p.productId}
              role="columnheader"
              dir="auto"
              className="min-w-0"
            >
              <p className="m-0 font-semibold leading-snug">{p.name}</p>
              {p.inStock === false ? (
                <p className="m-0 mt-0.5 text-xs text-red-700">
                  {copy("stores.stockOut")}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
      {shown.map((row) => {
        const both = !row.render && same(row.values[0], row.values[1]);
        const cell = (p: AssistantComparedProduct, i: 0 | 1) =>
          row.render
            ? (row.render(p, i) ?? <span className="opacity-40">–</span>)
            : (row.values[i] ?? <span className="opacity-40">–</span>);
        return (
          <div
            key={row.key}
            role="row"
            data-differs={both ? undefined : ""}
            className={`border-t border-black/[0.06] px-3 py-2 ${both ? "" : "bg-brand-surface"}`}
          >
            <div
              role="rowheader"
              className="mb-1 text-caption font-semibold uppercase tracking-wide opacity-55"
            >
              {row.label}
            </div>
            {both ? (
              <div role="cell" dir="auto" className="text-center leading-snug">
                {row.values[0]}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {products.map((p, i) => (
                  <div
                    key={p.productId}
                    role="cell"
                    dir="auto"
                    data-best={row.best === i ? "" : undefined}
                    className={`min-w-0 leading-snug ${row.clamp ? "line-clamp-3" : ""} ${row.best === i ? "text-emerald-800" : ""}`}
                  >
                    {cell(p, i as 0 | 1)}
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
