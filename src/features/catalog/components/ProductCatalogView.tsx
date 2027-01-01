"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PageLoading } from "@/components/ui/PageLoading";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { firstCurrencyCode, formatMoney } from "@/lib/format/money";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { usePromotionDiscovery } from "@/features/promotions/hooks/usePromotionDiscovery";
import { pageContainer, visuallyHidden } from "@/styles/siteChrome";
import { gridBand } from "@/styles/shopChrome";
import { catalogGridBeforeAbout, catalogLayout, catalogMain } from "../catalogChrome";
import {
  sortCatalogProducts,
  type CatalogProduct,
  type Concentration,
  type SortOption,
} from "../constants/catalogProducts";
import { CatalogInfiniteSentinel } from "./CatalogInfiniteSentinel";
import { CatalogCollectionEmpty } from "./catalog/CatalogCollectionEmpty";
import { CatalogFilters } from "./catalog/CatalogFilters";
import { CatalogGrid } from "./catalog/CatalogGrid";
import { CatalogAbout, CatalogHero } from "./catalog/CatalogHero";
import { CatalogToolbar } from "./catalog/CatalogToolbar";
import { CatalogActiveFilters, type ActiveFilterChip } from "./catalog/CatalogActiveFilters";
import { useListingNavigation } from "../hooks/useListingNavigation";
import {
  catalogListingHasActiveFilters,
  sortForAddress,
  type CatalogListingQuery,
  type CatalogListingSort,
  type StorefrontCatalogFacets,
  type StorefrontFacetOption,
} from "../types/catalogFacets";
import type {
  CatalogBannerSlide,
  CatalogPagination as CatalogPaginationMeta,
} from "../api/catalog.service";
import { useOverlayLock } from "@/lib/layout/overlayLock";
import { useProductListEvents } from "@/lib/analytics/useProductListEvents";

function priceBounds(products: readonly CatalogProduct[]) {
  const prices = products.map((p) => p.price ?? 0);
  if (!prices.length) return { floor: 0, ceil: 0 };
  return {
    floor: Math.floor(Math.min(...prices)),
    ceil: Math.ceil(Math.max(...prices)),
  };
}

function listingSortToUi(sort?: CatalogListingSort): SortOption {
  if (sort === "featured") return "featured";
  if (sort === "newest") return "newest";
  if (sort === "price_asc") return "price-asc";
  if (sort === "price_desc") return "price-desc";
  return "featured";
}

function uiSortToListing(sort: SortOption): CatalogListingSort | undefined {
  if (sort === "newest") return "newest";
  if (sort === "price-asc") return "price_asc";
  if (sort === "price-desc") return "price_desc";
  return "featured";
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
  /** Small line above the title (an offer list: the offer's badge, "50% off"). */
  eyebrow?: string | null;
  /** A link under the description (an offer list: back to every fragrance). */
  action?: { href: string; label: string } | null;
  /** Wide banner artwork (store banners): full width above the title. */
  wide?: boolean;
  /** Banner slides (phone / tablet / desktop art); two or more show as a slideshow. */
  slides?: CatalogBannerSlide[];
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
  keep,
  details,
  defaultSort,
  introAtEnd = false,
}: {
  /**
   * The banner's description (and, under a wide banner, its title) is drawn at the end of the
   * page, above the footer, with the "More details": collections and categories.
   */
  introAtEnd?: boolean;
  /** The listing's own order when the address names none (collections: price, high to low). */
  defaultSort?: CatalogListingSort;
  /** Drawn under the hero (the collection's description): the collection's "More details". */
  details?: ReactNode;
  /** Address parameters kept on every filter, sort or page change (O5: `offer`). */
  keep?: Record<string, string>;
  /** The live products could not be loaded (store unreachable): show an error with a retry. */
  loadFailed?: boolean;
  onRetry?: () => void;
  slug?: string;
  /**
   * Live catalog products. An empty array is a real "this collection has no
   * products" and shows the empty state.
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
  const listingNavigation = useListingNavigation(listingQuery, keep);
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
  const bannerSlides = banner?.slides;
  const bannerEyebrow = banner?.eyebrow?.trim() || "";
  const bannerActionHref = banner?.action?.href ?? "";
  const bannerActionLabel = banner?.action?.label ?? "";
  const meta = useMemo(() => {
    const name = bannerTitle?.trim() || "";
    const description = bannerDescription?.trim() || "";
    const action = bannerActionHref && bannerActionLabel ? { href: bannerActionHref, label: bannerActionLabel } : null;
    if (slug || name) {
      return {
        eyebrow: bannerEyebrow,
        title: name,
        titleEm: "",
        intro: description,
        action,
        heroImage: bannerImage ?? "",
        heroImageMobile: bannerMobileImage,
        heroSize: bannerSize,
        heroSlides: bannerWide ? bannerSlides : undefined,
        wide: bannerWide,
        filterCollection: undefined,
      };
    }
    return {
      eyebrow: "",
      title: copy("allProducts"),
      titleEm: "",
      intro: "",
      action: null,
      heroImage: "",
      heroImageMobile: "",
      wide: false,
      filterCollection: undefined,
    };
  }, [bannerImage, bannerMobileImage, bannerSize, bannerSlides, bannerWide, bannerDescription, bannerTitle, bannerEyebrow, bannerActionHref, bannerActionLabel, copy, slug]);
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
      const apiSort = sortForAddress(uiSortToListing(value), defaultSort);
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
  // Not while another filter's products are still on screen.
  const onProductClick = useProductListEvents(
    loading || updating ? null : { id: slug ?? "products", name: meta.title },
    filtered,
  );
  const discovery = usePromotionDiscovery(filtered.map((product) => product.id));
  const campaignTiles = discovery.data?.tiles ?? [];

  const allCount = serverFiltered
    ? (pagination?.total ?? products.length)
    : products.length;

  // Filter choices (and their names) come from the store's own facets only; a listing
  // without facets offers none, rather than a fixed design-time list (UAE-G219).
  const concentrationOptions: StorefrontFacetOption[] = serverFiltered
    ? (facets?.concentration ?? [])
    : [];

  const collectionOptions: StorefrontFacetOption[] = serverFiltered
    ? (facets?.houseCollection ?? [])
    : [];

  const noteOptions: StorefrontFacetOption[] = serverFiltered
    ? (facets?.featuredNote ?? [])
    : [];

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
  // The site's money format (the dirham / riyal sign), like the price slider; an unknown currency is
  // left out, never guessed.
  const chipPrice = (value: string) =>
    (currency && formatMoney(value, currency, { trimWholeAmounts: true })) || value;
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
                label: copy("catalog.filters.priceChipNoCurrency", {
                  min: chipPrice(listingQuery.minPrice ?? String(PRICE_FLOOR)),
                  max: chipPrice(listingQuery.maxPrice ?? String(PRICE_CEIL)),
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

  // The filter sheet covers the page on a phone: the page stays put and the floating chat button
  // hides, so it is not over "Apply filters" (UAE-G715).
  useOverlayLock(filtersOpen);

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
      <CatalogHero meta={meta} heroAlt={heroAlt} introAtEnd={introAtEnd} />
      {introAtEnd ? null : details}

      <section className={`${gridBand} ${introAtEnd && meta.intro ? catalogGridBeforeAbout : ""}`} aria-labelledby="grid-heading">
        <p className={visuallyHidden} id="grid-heading">
          {copy("catalog.gridHeading")}
        </p>

        {loading ? (
          <div className={pageContainer}>
            <PageLoading shape="grid" label={copy("loading")} />
          </div>
        ) : loadFailed ? (
          <div className={`${pageContainer} py-[clamp(3rem,7vw,6rem)] text-center`} role="alert">
            <p className="font-display text-display-sm leading-[1.1] font-medium">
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
              />
              <CatalogActiveFilters chips={activeChips} onRemove={removeFilter} onClearAll={clearAllFilters} />
              {updating ? (
                <p className="m-0 mb-3 text-label text-[var(--ink-2,#6b5f53)]" role="status">
                  {copy("catalog.filters.updating")}
                </p>
              ) : null}
              <div
                className={updating ? "pointer-events-none opacity-50 transition-opacity" : "transition-opacity"}
                onClickCapture={onProductClick}
              >
              <CatalogGrid
                products={filtered}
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
      {introAtEnd ? <CatalogAbout meta={meta}>{details}</CatalogAbout> : null}
    </div>
  );
}
