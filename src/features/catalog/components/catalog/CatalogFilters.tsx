"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { Concentration } from "../../constants/catalogProducts";
import type { StorefrontFacetOption } from "../../types/catalogFacets";
import {
  filtersApply,
  filtersBackdrop,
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
  return (
    <>
      <button
        type="button"
        className={filtersBackdrop(open)}
        aria-label={copy("catalog.filters.close")}
        tabIndex={open ? 0 : -1}
        onClick={onClose}
      />
      <aside className={filtersRail(open)} aria-label={copy("catalog.toolbar.filters")}>
        <div className={filtersHead}>
          <p className={filtersTitle}>{copy("filterBy")}</p>
          <button type="button" className={filtersClose} aria-label={copy("catalog.filters.close")} onClick={onClose}>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>

        <div className={filtersBody}>
          {showPrice ? (
            <div className={filtersGroup} role="group" aria-label={copy("catalog.filters.price")}>
              <p className={filtersLabel}>{copy("catalog.filters.price")}</p>
              {priceCeil <= priceFloor ? (
                // Every product here has the same price: nothing to slide (was a one-handle "AED 40 / AED 40").
                <p className="m-0 text-[0.85rem] text-[var(--ink-2,#6b5f53)]">
                  {currency
                    ? copy("catalog.filters.onePrice", { currency, price: priceFloor.toFixed(0) })
                    : copy("catalog.filters.onePriceNoCurrency", { price: priceFloor.toFixed(0) })}
                </p>
              ) : (
              <div className={priceRange}>
                <div className={priceValues}>
                  <span>
                    {currency} <strong>{priceMin.toFixed(0)}</strong>
                  </span>
                  <span>
                    {currency} <strong>{priceMax.toFixed(0)}</strong>
                  </span>
                </div>
                <div className={priceSlider}>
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
                    onChange={(event) => onPriceMax(Math.max(Number(event.target.value), priceMin))}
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

        <div className={filtersFoot}>
          <button type="button" className={filtersApply} onClick={onApply}>
            {copy("catalog.filters.apply")}
          </button>
        </div>
      </aside>
    </>
  );
}
