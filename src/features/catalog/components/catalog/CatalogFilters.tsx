"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { BottomSheet } from "@/components/ui/BottomSheet";
import type { Concentration } from "../../constants/catalogProducts";
import type { StorefrontFacetOption } from "../../types/catalogFacets";
import {
  filtersApply,
  filtersBody,
  filtersClose,
  filtersFoot,
  filtersGroup,
  filtersHead,
  filtersLabel,
  filtersRail,
  filtersTitle,
  priceFill,
  priceInput,
  priceRange,
  priceSlider,
  priceTrack,
  priceValues,
  railFilterCount,
} from "../../catalogChrome";
import { CatalogFilterChoices } from "./CatalogFilterChoices";
import { currencySign } from "@/lib/format/money";
import { nearerHandle, priceAtPoint } from "../../utils/priceTrackPick";

type CatalogFiltersProps = {
  open: boolean;
  onClose: () => void;
  /** The listing's currency code; null when not known (the bounds are shown without one). */
  currency: string | null;
  priceFloor: number;
  priceCeil: number;
  priceMin: number;
  priceMax: number;
  fillLeft: number;
  fillRight: number;
  onPriceMin: (value: number) => void;
  onPriceMax: (value: number) => void;
  showPrice: boolean;
  allCount: number;
  /** Each group's "All" count: the listing once that group is cleared (other filters kept). */
  allCounts: { concentration: number; houseCollection: number; featuredNote: number; fragranceFamily: number };
  serverFiltered: boolean;
  showConcentration: boolean;
  concentration: string;
  concentrationOptions: StorefrontFacetOption[];
  onConcentration: (value: "all" | Concentration | string) => void;
  showCollection: boolean;
  collection: string;
  collectionOptions: StorefrontFacetOption[];
  onCollection: (value: string) => void;
  showNotes: boolean;
  note: string;
  noteOptions: StorefrontFacetOption[];
  onNote: (value: string) => void;
  showFragranceFamily: boolean;
  fragranceFamily: string;
  fragranceFamilyOptions: StorefrontFacetOption[];
  onFragranceFamily: (value: string) => void;
  onApply: () => void;
};

export function CatalogFilters({
  open,
  onClose,
  currency,
  priceFloor,
  priceCeil,
  priceMin,
  priceMax,
  fillLeft,
  fillRight,
  onPriceMin,
  onPriceMax,
  showPrice,
  allCount,
  allCounts,
  serverFiltered,
  showConcentration,
  concentration,
  concentrationOptions,
  onConcentration,
  showCollection,
  collection,
  collectionOptions,
  onCollection,
  showNotes,
  note,
  noteOptions,
  onNote,
  showFragranceFamily,
  fragranceFamily,
  fragranceFamilyOptions,
  onFragranceFamily,
  onApply,
}: CatalogFiltersProps) {
  const copy = useShopCopy();
  // Phones and small tablets: the filters are a bottom sheet on the site's modal dialog (UAE-G844):
  // focus moves in, Tab stays inside, Escape / backdrop / close return focus to Filters, the page
  // behind is inert. Wider screens: the rail beside the products.
  const asSheet = useMediaQuery("(max-width: 860px)");
  /** The money a slider handle stands for, as screen readers say it ("AED 120"). */
  // The slider's ends in the site's money format (the dirham / riyal sign, UAE-G900), not "AED 100"
  // (Azure dev QA-16).
  const priceText = (value: number) =>
    currency ? formatMoney(Math.round(value), currency, { trimWholeAmounts: true }) : value.toFixed(0);
  // A press anywhere on the bar moves the nearer handle there, and a drag goes on with it (owner,
  // 2026-12-21); the handles themselves still drag natively and answer the keyboard.
  const pressedHandle = useRef<"min" | "max" | null>(null);
  const priceFromPointer = (event: PointerEvent<HTMLDivElement>) => {
    const bar = event.currentTarget.getBoundingClientRect();
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    return priceAtPoint(event.clientX, bar, priceFloor, priceCeil, rtl);
  };
  const movePressedHandle = (price: number) => {
    if (pressedHandle.current === "min") onPriceMin(Math.min(price, priceMax));
    else if (pressedHandle.current === "max") onPriceMax(Math.max(price, priceMin));
  };
  const onBarDown = (event: PointerEvent<HTMLDivElement>) => {
    // A handle's own press is the range input's (its target); only the bar around them lands here.
    if (event.target !== event.currentTarget || event.button !== 0) return;
    const price = priceFromPointer(event);
    pressedHandle.current = nearerHandle(price, priceMin, priceMax);
    event.currentTarget.setPointerCapture(event.pointerId);
    movePressedHandle(price);
  };
  const onBarMove = (event: PointerEvent<HTMLDivElement>) => {
    if (pressedHandle.current) movePressedHandle(priceFromPointer(event));
  };
  const onBarUp = () => {
    pressedHandle.current = null;
  };
  const body = (
        <div className={filtersBody}>
          {showPrice ? (
            <div className={filtersGroup} role="group" aria-label={copy("catalog.filters.price")}>
              <p className={filtersLabel}>{copy("catalog.filters.price")}</p>
              {priceCeil <= priceFloor ? (
                // Every product here has the same price: nothing to slide (was a one-handle "AED 40 / AED 40").
                <p className="m-0 text-label text-[var(--ink-2,#6b5f53)]">
                  {copy("catalog.filters.onePriceNoCurrency", { price: priceText(priceFloor) })}
                </p>
              ) : (
              <div className={priceRange}>
                <div className={priceValues}>
                  {/* The site's money format (⃃ / ⃁), like the slider's own values (QA-16). */}
                  <span>
                    <strong>{priceText(priceMin)}</strong>
                  </span>
                  <span>
                    <strong>{priceText(priceMax)}</strong>
                  </span>
                </div>
                <div
                  className={priceSlider}
                  onPointerDown={onBarDown}
                  onPointerMove={onBarMove}
                  onPointerUp={onBarUp}
                  onPointerCancel={onBarUp}
                >
                  <div className={priceTrack} />
                  <div
                    className={priceFill}
                    style={{ insetInlineStart: `${fillLeft}%`, insetInlineEnd: `${fillRight}%` }}
                  />
                  <input
                    className={priceInput}
                    type="range"
                    min={priceFloor}
                    max={priceCeil}
                    value={priceMin}
                    step={1}
                    aria-label={copy("catalog.filters.minPrice")}
                    aria-valuetext={priceText(priceMin)}
                    onChange={(event) => onPriceMin(Math.min(Number(event.target.value), priceMax))}
                  />
                  <input
                    className={priceInput}
                    type="range"
                    min={priceFloor}
                    max={priceCeil}
                    value={priceMax}
                    step={1}
                    aria-label={copy("catalog.filters.maxPrice")}
                    aria-valuetext={priceText(priceMax)}
                    onChange={(event) => onPriceMax(Math.max(Number(event.target.value), priceMin))}
                  />
                </div>
                {/* Typed amounts: the same range without dragging small handles (UAE-G844). */}
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <PriceBox
                    label={copy("catalog.filters.minPrice")}
                    currency={currency}
                    value={priceMin}
                    min={priceFloor}
                    max={priceMax}
                    onCommit={onPriceMin}
                  />
                  <PriceBox
                    label={copy("catalog.filters.maxPrice")}
                    currency={currency}
                    value={priceMax}
                    min={priceMin}
                    max={priceCeil}
                    onCommit={onPriceMax}
                  />
                </div>
              </div>
              )}
            </div>
          ) : null}

          {showConcentration ? (
            <CatalogFilterChoices
              label={copy("catalog.filters.concentration")}
              allLabel={`${copy("catalog.filters.all")} `}
              allSuffix={<span className={railFilterCount}>({serverFiltered ? allCounts.concentration : allCount})</span>}
              value={concentration}
              options={concentrationOptions}
              onChange={onConcentration}
            />
          ) : null}

          {showCollection ? (
            <CatalogFilterChoices
              label={copy("catalog.filters.collection")}
              allLabel={copy("catalog.filters.allCollections")}
              allSuffix={serverFiltered ? <span className={railFilterCount}> ({allCounts.houseCollection})</span> : null}
              value={collection}
              options={collectionOptions}
              onChange={onCollection}
            />
          ) : null}

          {showNotes ? (
            <CatalogFilterChoices
              label={copy("catalog.filters.note")}
              allLabel={copy("catalog.filters.allNotes")}
              allSuffix={serverFiltered ? <span className={railFilterCount}> ({allCounts.featuredNote})</span> : null}
              value={note}
              options={noteOptions}
              onChange={onNote}
            />
          ) : null}

          {showFragranceFamily ? (
            <CatalogFilterChoices
              label={copy("product.fragranceFamily")}
              allLabel={copy("catalog.filters.allFamilies")}
              allSuffix={serverFiltered ? <span className={railFilterCount}> ({allCounts.fragranceFamily})</span> : null}
              value={fragranceFamily}
              options={fragranceFamilyOptions}
              onChange={onFragranceFamily}
            />
          ) : null}
        </div>
  );
  const foot = (
        <div className={filtersFoot}>
          <button type="button" className={filtersApply} onClick={onApply}>
            {copy("catalog.filters.apply")}
          </button>
        </div>
  );

  if (asSheet) {
    return (
      <BottomSheet open={open} onClose={onClose} title={copy("filterBy")} footer={foot}>
        {body}
      </BottomSheet>
    );
  }
  return (
    <aside className={filtersRail(open)} aria-label={copy("catalog.toolbar.filters")}>
      <div className={filtersHead}>
        <p className={filtersTitle}>{copy("filterBy")}</p>
        <button type="button" className={filtersClose} aria-label={copy("catalog.filters.close")} onClick={onClose}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </div>
      {body}
      {foot}
    </aside>
  );
}

/** A typed price bound, applied when the shopper leaves the box or presses Enter (kept within range). */
function PriceBox({
  label,
  currency,
  value,
  min,
  max,
  onCommit,
}: {
  label: string;
  currency: string | null;
  value: number;
  min: number;
  max: number;
  onCommit: (value: number) => void;
}): ReactNode {
  const commit = (raw: string) => {
    const typed = Number(raw.replace(/[^\d.]/g, ""));
    if (!raw.trim() || !Number.isFinite(typed)) return;
    onCommit(Math.min(max, Math.max(min, Math.round(typed))));
  };
  return (
    <label className="grid gap-1 text-caption text-[var(--ink-2)]">
      <span>{label}</span>
      <span className="flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--line)] bg-white px-3 focus-within:border-[var(--ink)]">
        {/* The currency's sign at the number's size (UAE-G900); the field's name keeps the code. */}
        {currency ? (
          currencySign(currency) ? (
            <span aria-hidden="true" className="text-body-lg text-[var(--ink)]">
              {currencySign(currency)}
            </span>
          ) : (
            <span aria-hidden="true">{currency}</span>
          )
        ) : null}
        <input
          key={value}
          className="w-full min-w-0 border-0 bg-transparent p-0 text-body-lg text-[var(--ink)] outline-none"
          type="text"
          inputMode="numeric"
          dir="ltr"
          defaultValue={value.toFixed(0)}
          aria-label={currency ? `${label} (${currency})` : label}
          onBlur={(event) => commit(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commit(event.currentTarget.value);
            }
          }}
        />
      </span>
    </label>
  );
}
