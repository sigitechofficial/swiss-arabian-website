"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PageLoading } from "@/components/ui/PageLoading";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { firstCurrencyCode } from "@/lib/format/money";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { usePromotionDiscovery } from "@/features/promotions/hooks/usePromotionDiscovery";
import { pageContainer, visuallyHidden } from "@/styles/siteChrome";
import { gridBand } from "@/styles/shopChrome";
import { catalogLayout, catalogMain } from "../catalogChrome";
import {
  COLLECTION_LABELS,
  CONCENTRATION_LABELS,
  NOTE_LABELS,
  sortCatalogProducts,
  type CatalogProduct,
  type Concentration,
  type SortOption,
} from "../constants/catalogProducts";
import { CatalogInfiniteSentinel } from "./CatalogInfiniteSentinel";
import { CatalogCollectionEmpty } from "./catalog/CatalogCollectionEmpty";
import { CatalogFilters } from "./catalog/CatalogFilters";
import { CatalogGrid } from "./catalog/CatalogGrid";
import { CatalogHero } from "./catalog/CatalogHero";
import { CatalogToolbar } from "./catalog/CatalogToolbar";
import { CatalogActiveFilters, type ActiveFilterChip } from "./catalog/CatalogActiveFilters";
import { useListingNavigation } from "../hooks/useListingNavigation";
import {
  catalogListingHasActiveFilters,
  type CatalogListingQuery,
  type CatalogListingSort,
  type StorefrontCatalogFacets,
  type StorefrontFacetOption,
} from "../types/catalogFacets";
import type { CatalogPagination as CatalogPaginationMeta } from "../api/catalog.service";

function priceBounds(products: readonly CatalogProduct[]) {
  const prices = products.map((p) => p.price ?? 0);
  if (!prices.length) return { floor: 0, ceil: 0 };
  return {
    floor: Math.floor(Math.min(...prices)),
    ceil: Math.ceil(Math.max(...prices)),
  };
}

function listingSortToUi(sort?: CatalogListingSort): SortOption {
  if (sort === "newest") return "newest";
  if (sort === "price_asc") return "price-asc";
  if (sort === "price_desc") return "price-desc";
  return "featured";
}

function uiSortToListing(sort: SortOption): CatalogListingSort | undefined {
  if (sort === "newest") return "newest";
  if (sort === "price-asc") return "price_asc";
  if (sort === "price-desc") return "price_desc";
  return undefined;
}

export type CatalogBannerSize = {
  width: number | null;
  height: number | null;
  mobileWidth: number | null;
  mobileHeight: number | null;
};

/** Banner supplied by the collections API; falls back to the static hero. */
export type CatalogBanner = {
  image?: string | null;
  mobileImage?: string | null;
  /** Pixel sizes of the banner images (reserve the space while they load). */
  size?: CatalogBannerSize | null;
  imageAlt?: string | null;
  description?: string | null;
  title?: string | null;
  /** Wide banner artwork (store banners): full width above the title. */
  wide?: boolean;
};

export function ProductCatalogView({
  slug,
  products: productsProp,
  banner,
  loading = false,
  updating = false,
  listingQuery,
  facets = null,
  pagination = null,
  serverFiltered = false,
  hasNextPage = false,
  isFetchingNextPage = false,
  onLoadMore,
  loadFailed = false,
  onRetry,
}: {
  /** The live products could not be loaded (store unreachable): show an error with a retry. */
  loadFailed?: boolean;
  onRetry?: () => void;
  slug?: string;
  /**
   * Live catalog products. Omitted → the static catalog (unchanged). An empty
   * array is a real "this collection has no products" and shows the empty state.
   */
  products?: CatalogProduct[];
  banner?: CatalogBanner | null;
  /** Live products are still loading — keep the hero, hold the grid. */
  loading?: boolean;
  /** A new filter's results are loading; the previous ones stay on screen meanwhile. */
  updating?: boolean;
  listingQuery?: CatalogListingQuery;
  facets?: StorefrontCatalogFacets | null;
  pagination?: CatalogPaginationMeta | null;
  serverFiltered?: boolean;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  onLoadMore?: () => void;
}) {
  const listingNavigation = useListingNavigation(listingQuery);
  const { pathname } = listingNavigation;
  const copy = useShopCopy();
  const urlDriven = Boolean(listingQuery);
  const products = useMemo(() => productsProp ?? [], [productsProp]);

  const bannerImage = banner?.image;
  const bannerMobileImage = banner?.mobileImage ?? "";
  const bannerWide = banner?.wide === true;
  const bannerSize = banner?.size ?? null;
  const bannerDescription = banner?.description;
  const bannerTitle = banner?.title;
  const meta = useMemo(() => {
    const name = bannerTitle?.trim() || "";
    const description = bannerDescription?.trim() || "";
    if (slug || name) {
      return {
        eyebrow: "",
        title: name,
        titleEm: "",
        intro: description,
        heroImage: bannerImage ?? "",
        heroImageMobile: bannerMobileImage,
        heroSize: bannerSize,
        wide: bannerWide,
        filterCollection: undefined,
      };
    }
    return {
      eyebrow: "",
      title: copy("allProducts"),
      titleEm: "",
      intro: "",
      heroImage: "",
      heroImageMobile: "",
      wide: false,
      filterCollection: undefined,
    };
  }, [bannerImage, bannerMobileImage, bannerSize, bannerWide, bannerDescription, bannerTitle, copy, slug]);
  // Banners without their own alt text are described by the collection name.
  const heroAlt = bannerImage ? banner?.imageAlt?.trim() || meta.title : "";

  const facetPrice = facets?.price;
  const { floor: PRICE_FLOOR, ceil: PRICE_CEIL } = useMemo(() => {
    if (facetPrice) {
      const floor = Math.floor(Number(facetPrice.min));
      const ceil = Math.ceil(Number(facetPrice.max));
      if (Number.isFinite(floor) && Number.isFinite(ceil) && ceil >= floor) {
        return { floor, ceil };
      }
    }
    return priceBounds(products);
  }, [facetPrice, products]);

  const marketCurrency = useMarketCurrency();
  // The listing's own currency (price range, else its products), else the selected market's.
  const currency = firstCurrencyCode(
    facetPrice?.currencyCode,
    products.find((p) => p.currency)?.currency,
    marketCurrency,
  );

  const [localConcentration, setLocalConcentration] = useState<"all" | Concentration>("all");
  const [localCollection, setLocalCollection] = useState<string>(
    meta.filterCollection ?? "all",
  );
  const [localNote, setLocalNote] = useState<string>("all");
  const [localSort, setLocalSort] = useState<SortOption>("featured");
  const [priceMin, setPriceMin] = useState(PRICE_FLOOR);
  const [priceMax, setPriceMax] = useState(PRICE_CEIL);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const pricePushTimer = useRef<number | undefined>(undefined);

  const concentration = urlDriven
    ? (listingQuery?.concentration as Concentration | undefined) ?? "all"
    : localConcentration;
  const collection = urlDriven
    ? listingQuery?.houseCollection ?? "all"
    : localCollection;
  const note = urlDriven ? listingQuery?.featuredNote ?? "all" : localNote;
  const fragranceFamily = urlDriven
    ? listingQuery?.fragranceFamily ?? "all"
    : "all";
  const sort: SortOption = urlDriven
    ? listingSortToUi(listingQuery?.sort)
    : localSort;

  const [seededBounds, setSeededBounds] = useState({
    floor: PRICE_FLOOR,
    ceil: PRICE_CEIL,
  });
  if (seededBounds.floor !== PRICE_FLOOR || seededBounds.ceil !== PRICE_CEIL) {
    setSeededBounds({ floor: PRICE_FLOOR, ceil: PRICE_CEIL });
    const urlMin = listingQuery?.minPrice ? Number(listingQuery.minPrice) : PRICE_FLOOR;
    const urlMax = listingQuery?.maxPrice ? Number(listingQuery.maxPrice) : PRICE_CEIL;
    setPriceMin(
      Number.isFinite(urlMin) ? Math.min(Math.max(urlMin, PRICE_FLOOR), PRICE_CEIL) : PRICE_FLOOR,
    );
    setPriceMax(
      Number.isFinite(urlMax) ? Math.max(Math.min(urlMax, PRICE_CEIL), PRICE_FLOOR) : PRICE_CEIL,
    );
  }

  const { push: pushListing, patch: patchListing, clearFilters } = listingNavigation;

  const setConcentration = (value: "all" | Concentration | string) => {
    if (urlDriven) {
      patchListing({
        concentration: value === "all" ? undefined : String(value),
      });
      return;
    }
    setLocalConcentration(value === "all" ? "all" : (value as Concentration));
  };

  const setCollection = (value: string) => {
    if (urlDriven) {
      patchListing({
        houseCollection: value === "all" ? undefined : value,
      });
      return;
    }
    setLocalCollection(value);
  };

  const setNote = (value: string) => {
    if (urlDriven) {
      patchListing({ featuredNote: value === "all" ? undefined : value });
      return;
    }
    setLocalNote(value);
  };

  const setFragranceFamily = (value: string) => {
    if (urlDriven) {
      patchListing({ fragranceFamily: value === "all" ? undefined : value });
    }
  };

  const setSort = (value: SortOption) => {
    if (urlDriven) {
      const apiSort = uiSortToListing(value);
      patchListing({ sort: apiSort });
      return;
    }
    setLocalSort(value);
  };

  // The slider writes the price range to the URL from the shopper's own
  // action (debounced), so seeding the slider from the URL never echoes back.
  const schedulePricePush = (min: number, max: number) => {
    window.clearTimeout(pricePushTimer.current);
    if (!urlDriven || !listingQuery) return;
    const query = listingQuery;
    pricePushTimer.current = window.setTimeout(() => {
      const atBounds = min === PRICE_FLOOR && max === PRICE_CEIL;
      const minPrice = atBounds ? undefined : String(min);
      const maxPrice = atBounds ? undefined : String(max);
      if (minPrice === query.minPrice && maxPrice === query.maxPrice) return;
      pushListing({ ...query, minPrice, maxPrice, page: 1 });
    }, 400);
  };
  useEffect(() => () => window.clearTimeout(pricePushTimer.current), []);

  const onPriceMin = (value: number) => {
    setPriceMin(value);
    schedulePricePush(value, priceMax);
  };
  const onPriceMax = (value: number) => {
    setPriceMax(value);
    schedulePricePush(priceMin, value);
  };

  const filtered = useMemo(() => {
    if (serverFiltered) return products;
    const byFacets = products.filter((p) => {
      if (concentration !== "all" && p.concentration !== concentration) return false;
      if (collection !== "all" && p.collection !== collection) return false;
      if (note !== "all" && p.note !== note) return false;
      const price = p.price ?? 0;
      if (price < priceMin || price > priceMax) return false;
      return true;
    });
    return sortCatalogProducts(byFacets, sort);
  }, [
    serverFiltered,
    products,
    concentration,
    collection,
    note,
    priceMin,
    priceMax,
    sort,
  ]);
  const discovery = usePromotionDiscovery(filtered.map((product) => product.id));
  const campaignTiles = discovery.data?.tiles ?? [];

  const allCount = serverFiltered
    ? (pagination?.total ?? products.length)
    : products.length;

  const countFor = (predicate: (p: CatalogProduct) => boolean) =>
    products.filter(predicate).length;

  const concentrationOptions: StorefrontFacetOption[] = serverFiltered
    ? (facets?.concentration ?? [])
    : (Object.keys(CONCENTRATION_LABELS) as Concentration[]).map((code) => ({
        code,
        label: CONCENTRATION_LABELS[code],
        count: countFor((p) => p.concentration === code),
      }));

  const collectionOptions: StorefrontFacetOption[] = serverFiltered
    ? (facets?.houseCollection ?? [])
    : Object.keys(COLLECTION_LABELS).map((code) => ({
        code,
        label: COLLECTION_LABELS[code] ?? code,
        count: countFor((p) => p.collection === code),
      }));

  const noteOptions: StorefrontFacetOption[] = serverFiltered
    ? (facets?.featuredNote ?? [])
    : Object.keys(NOTE_LABELS)
        .filter((key) => products.some((p) => p.note === key))
        .map((code) => ({
          code,
          label: NOTE_LABELS[code] ?? code,
          count: countFor((p) => p.note === code),
        }));

  const fragranceFamilyOptions: StorefrontFacetOption[] = serverFiltered
    ? (facets?.fragranceFamily ?? [])
    : [];

  const showPrice = !serverFiltered || Boolean(facetPrice);
  const showConcentration = concentrationOptions.length > 0;
  const showCollection = collectionOptions.length > 0;
  const showNotes = noteOptions.length > 0;
  const showFragranceFamily =
    fragranceFamilyOptions.length > 0 || fragranceFamily !== "all";

  // U111: what the listing is filtered by, as removable chips above the grid.
  const optionLabel = (options: StorefrontFacetOption[], code: string) =>
    options.find((option) => option.code === code)?.label ?? code;
  const resetPriceSlider = () => {
    window.clearTimeout(pricePushTimer.current);
    setPriceMin(PRICE_FLOOR);
    setPriceMax(PRICE_CEIL);
  };
  const activeChips: ActiveFilterChip[] =
    urlDriven && listingQuery
      ? [
          fragranceFamily !== "all"
            ? { key: "fragranceFamily", label: optionLabel(fragranceFamilyOptions, fragranceFamily) }
            : null,
          concentration !== "all"
            ? { key: "concentration", label: optionLabel(concentrationOptions, concentration) }
            : null,
          collection !== "all"
            ? { key: "houseCollection", label: optionLabel(collectionOptions, collection) }
            : null,
          note !== "all" ? { key: "featuredNote", label: optionLabel(noteOptions, note) } : null,
          listingQuery.minPrice || listingQuery.maxPrice
            ? {
                key: "price",
                // An unknown currency is left out, never guessed.
                label: currency
                  ? copy("catalog.filters.priceChip", {
                      currency,
                      min: listingQuery.minPrice ?? String(PRICE_FLOOR),
                      max: listingQuery.maxPrice ?? String(PRICE_CEIL),
                    })
                  : copy("catalog.filters.priceChipNoCurrency", {
                      min: listingQuery.minPrice ?? String(PRICE_FLOOR),
                      max: listingQuery.maxPrice ?? String(PRICE_CEIL),
                    }),
              }
            : null,
        ].filter((chip): chip is ActiveFilterChip => chip !== null)
      : [];
  const removeFilter = (key: string) => {
    if (key === "fragranceFamily") setFragranceFamily("all");
    else if (key === "concentration") setConcentration("all");
    else if (key === "houseCollection") setCollection("all");
    else if (key === "featuredNote") setNote("all");
    else if (key === "price") {
      resetPriceSlider();
      patchListing({ minPrice: undefined, maxPrice: undefined });
    }
  };
  const clearAllFilters = () => {
    resetPriceSlider();
    clearFilters();
  };

  const hasActiveFilters = listingQuery
    ? catalogListingHasActiveFilters(listingQuery) ||
      priceMin > PRICE_FLOOR ||
      priceMax < PRICE_CEIL
    : concentration !== "all" ||
      collection !== "all" ||
      note !== "all" ||
      priceMin > PRICE_FLOOR ||
      priceMax < PRICE_CEIL;

  const emptyCollection =
    Boolean(productsProp) &&
    productsProp!.length === 0 &&
    !hasActiveFilters;

  useEffect(() => {
    if (!filtersOpen) return;
    const html = document.documentElement;
    const { body } = document;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, [filtersOpen]);

  // F54: a filter change from further down the page brings the top of the results into view
  // (the shopper stayed where they were, often at the footer once the list got shorter).
  const resultsRef = useRef<HTMLDivElement>(null);
  const filterKey = listingQuery
    ? JSON.stringify({ ...listingQuery, page: undefined })
    : "";
  const previousFilterKey = useRef(filterKey);
  useEffect(() => {
    if (previousFilterKey.current === filterKey) return;
    previousFilterKey.current = filterKey;
    const top = resultsRef.current?.getBoundingClientRect().top;
    // The site header is fixed (its height changes with the announcement bar): measured now.
    const headerBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    if (top == null || top >= headerBottom) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: window.scrollY + top - headerBottom - 16, behavior: reduce ? "auto" : "smooth" });
  }, [filterKey]);

  const span = PRICE_CEIL - PRICE_FLOOR || 1;
  const fillLeft = ((priceMin - PRICE_FLOOR) / span) * 100;
  const fillRight = 100 - ((priceMax - PRICE_FLOOR) / span) * 100;

  const applyFilters = () => {
    window.clearTimeout(pricePushTimer.current);
    if (urlDriven && listingQuery) {
      const atBounds = priceMin === PRICE_FLOOR && priceMax === PRICE_CEIL;
      pushListing({
        ...listingQuery,
        minPrice: atBounds ? undefined : String(priceMin),
        maxPrice: atBounds ? undefined : String(priceMax),
        page: 1,
      });
    }
    setFiltersOpen(false);
  };

  return (
    <div>
      <CatalogHero meta={meta} heroAlt={heroAlt} />

      <section className={gridBand} aria-labelledby="grid-heading">
        <p className={visuallyHidden} id="grid-heading">
          Products
        </p>

        {loading ? (
          <div className={pageContainer}>
            <PageLoading label={copy("loading")} />
          </div>
        ) : loadFailed ? (
          <div className={`${pageContainer} py-[clamp(3rem,7vw,6rem)] text-center`} role="alert">
            <p className="font-display text-[1.75rem] leading-[1.1] font-medium">
              {copy("productsLoadFailed")}
            </p>
            {onRetry ? (
              <p className="mt-4">
                <button type="button" className="underline underline-offset-2" onClick={onRetry}>
                  {copy("tryAgain")}
                </button>
              </p>
            ) : null}
          </div>
        ) : emptyCollection ? (
          <CatalogCollectionEmpty />
        ) : (
          <div className={`${catalogLayout} ${pageContainer}`}>
            <CatalogFilters
              open={filtersOpen}
              onClose={() => setFiltersOpen(false)}
              currency={currency}
              priceFloor={PRICE_FLOOR}
              priceCeil={PRICE_CEIL}
              priceMin={priceMin}
              priceMax={priceMax}
              fillLeft={fillLeft}
              fillRight={fillRight}
              onPriceMin={onPriceMin}
              onPriceMax={onPriceMax}
              showPrice={showPrice}
              allCount={allCount}
              allCounts={{
                concentration: facets?.allCounts?.concentration ?? allCount,
                houseCollection: facets?.allCounts?.houseCollection ?? allCount,
                featuredNote: facets?.allCounts?.featuredNote ?? allCount,
                fragranceFamily: facets?.allCounts?.fragranceFamily ?? allCount,
              }}
              serverFiltered={serverFiltered}
              showConcentration={showConcentration}
              concentration={concentration}
              concentrationOptions={concentrationOptions}
              onConcentration={setConcentration}
              showCollection={showCollection}
              collection={collection}
              collectionOptions={collectionOptions}
              onCollection={setCollection}
              showNotes={showNotes}
              note={note}
              noteOptions={noteOptions}
              onNote={setNote}
              showFragranceFamily={showFragranceFamily}
              fragranceFamily={fragranceFamily}
              fragranceFamilyOptions={fragranceFamilyOptions}
              onFragranceFamily={setFragranceFamily}
              onApply={applyFilters}
            />
            <div
              ref={resultsRef}
              className={catalogMain}
              aria-busy={updating || undefined}
            >
              <CatalogToolbar
                filtersOpen={filtersOpen}
                onToggleFilters={() => setFiltersOpen((open) => !open)}
                shown={filtered.length}
                total={allCount}
                sort={sort}
                onSort={setSort}
                serverFiltered={serverFiltered}
              />
              <CatalogActiveFilters chips={activeChips} onRemove={removeFilter} onClearAll={clearAllFilters} />
              {updating ? (
                <p className="m-0 mb-3 text-[0.85rem] text-[var(--ink-2,#6b5f53)]" role="status">
                  {copy("catalog.filters.updating")}
                </p>
              ) : null}
              <div className={updating ? "pointer-events-none opacity-50 transition-opacity" : "transition-opacity"}>
              <CatalogGrid
                products={filtered}
                collectionSlug={slug}
                campaignTiles={campaignTiles}
                discovery={discovery.data}
              />
              </div>
              {serverFiltered && onLoadMore ? (
                <CatalogInfiniteSentinel
                  nextHref={
                    pagination && pagination.page < pagination.totalPages
                      ? `${pathname}?page=${pagination.page + 1}`
                      : null
                  }
                  disabled={!hasNextPage}
                  loading={isFetchingNextPage}
                  onVisible={onLoadMore}
                />
              ) : null}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
