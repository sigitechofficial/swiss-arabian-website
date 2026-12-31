"use client";

import { useCallback, useMemo } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  CATALOG_PAGE_SIZE,
  catalogKeys,
  fetchCatalogSearch,
  fetchProducts,
  type CatalogSearchSort,
  type ProductListResult,
  DEFAULT_SEARCH_SORT,
} from "@/features/catalog/api/catalog.service";
import { useDebounce } from "@/hooks/useDebounce";
import type { SearchReading } from "../api/searchReading";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { SEARCH_DEBOUNCE_MS, SEARCH_MIN_QUERY_LENGTH, SEARCH_PAGE_SIZE } from "../constants";

type UseCatalogSearchOptions = {
  limit?: number;
  page?: number;
  sort?: CatalogSearchSort;
  /**
   * What to show before the shopper has typed enough. The guide forbids
   * calling search with a blank `q` (it dumps the whole catalog), so the
   * preview comes from the products list instead.
   */
  previewWhenEmpty?: boolean;
  /** Skip debounce — use for `/search?q=` where the query is already committed. */
  immediate?: boolean;
  /** Append pages on scroll instead of replacing them. */
  infinite?: boolean;
};

export type CatalogSearchState = {
  products: ProductListResult["products"];
  /** How the shop read the search (corrected words, partial matches, what it names); null before the answer. */
  reading: SearchReading | null;
  total: number;
  totalPages: number;
  /** Query is below the minimum length — nothing was requested. */
  tooShort: boolean;
  /** Results shown are the browse preview, not matches for a query. */
  isPreview: boolean;
  isLoading: boolean;
  isFetching: boolean;
  /**
   * A query long enough to search is typed but its answer is not here yet: still in the debounce,
   * or its request is on its way (UAE-G830). Results on screen may be the previous query's.
   */
  isSearching: boolean;
  /**
   * The results on screen are the server's answer to exactly what is typed, not the previous
   * search's kept while the next is on its way: only then may "no matches" be said (UAE-G830) or the
   * search be reported with its count. Stays true while the next page loads.
   */
  isSettled: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => void;
  isError: boolean;
  refetch: () => void;
};

/**
 * Shared search data source for the header dropdown, the overlay and the
 * `/search` page, so all three debounce and gate identically.
 */
export function useCatalogSearch(
  rawQuery: string,
  options: UseCatalogSearchOptions = {},
): CatalogSearchState {
  const market = useSelectedCatalogMarket();
  const zoneCode = market?.zoneCode ?? "";
  const salesChannelCode = market?.salesChannelCode ?? "";
  const limit = options.limit ?? SEARCH_PAGE_SIZE;
  const page = options.page ?? 1;
  const sort = options.sort ?? DEFAULT_SEARCH_SORT;
  const previewWhenEmpty = options.previewWhenEmpty ?? false;
  const immediate = options.immediate ?? false;
  const infinite = options.infinite ?? false;

  const debounced = useDebounce(rawQuery.trim(), SEARCH_DEBOUNCE_MS);
  const query = (immediate ? rawQuery : debounced).trim();
  const tooShort = query.length < SEARCH_MIN_QUERY_LENGTH;
  const isPreview = tooShort && previewWhenEmpty;
  const keepThisMarket = <T,>(
    previous: T | undefined,
    previousQuery: { queryKey: readonly unknown[] } | undefined,
  ) => {
    const key = previousQuery?.queryKey ?? [];
    if (!zoneCode || !salesChannelCode) return undefined;
    if (!key.includes(zoneCode) || !key.includes(salesChannelCode)) return undefined;
    return previous;
  };

  const search = useQuery({
    queryKey: [...catalogKeys.search(query, zoneCode, page, limit, sort), salesChannelCode],
    queryFn: () =>
      fetchCatalogSearch(zoneCode, { q: query, page, limit, sort, context: market }),
    enabled: Boolean(market) && !tooShort && !infinite,
    placeholderData: keepThisMarket,
  });

  const infiniteSearch = useInfiniteQuery({
    queryKey: [...catalogKeys.search(query, zoneCode, 1, limit, sort), salesChannelCode, "infinite"],
    queryFn: ({ pageParam }) =>
      fetchCatalogSearch(zoneCode, {
        q: query,
        page: pageParam,
        limit,
        sort,
        context: market,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const { page: current, totalPages } = lastPage.pagination;
      return current < totalPages ? current + 1 : undefined;
    },
    enabled: Boolean(market) && !tooShort && infinite,
    placeholderData: keepThisMarket,
  });

  const preview = useQuery({
    queryKey: catalogKeys.list(zoneCode, 1, limit),
    queryFn: () => fetchProducts(zoneCode, { page: 1, limit }, market),
    enabled: Boolean(market) && isPreview,
    placeholderData: keepThisMarket,
    staleTime: 5 * 60 * 1000,
  });

  const products = useMemo(() => {
    if (isPreview) return preview.data?.products ?? [];
    if (infinite) {
      const seen = new Set<string>();
      return (infiniteSearch.data?.pages ?? [])
        .flatMap((item) => item.products)
        .filter((product) => {
          if (seen.has(product.id)) return false;
          seen.add(product.id);
          return true;
        });
    }
    return search.data?.products ?? [];
  }, [infinite, infiniteSearch.data?.pages, isPreview, preview.data?.products, search.data?.products]);

  const pagination = isPreview
    ? preview.data?.pagination
    : infinite
      ? infiniteSearch.data?.pages[0]?.pagination
      : search.data?.pagination;

  const { fetchNextPage: fetchNextSearchPage } = infiniteSearch;
  const fetchNextPage = useCallback(() => {
    void fetchNextSearchPage();
  }, [fetchNextSearchPage]);

  const activePending = isPreview ? preview : infinite ? infiniteSearch : search;
  // What is typed has not reached the server's answer yet (debounce, request, or no market yet).
  const typed = rawQuery.trim();
  // `isFetching` cannot tell: it is also on while the next page loads, and off while a request waits
  // for the connection with the previous products still shown.
  const answered =
    typed === query && Boolean(market) && activePending.isSuccess && !activePending.isPlaceholderData;
  const searching =
    typed.length >= SEARCH_MIN_QUERY_LENGTH &&
    !answered &&
    (typed !== query || !market || activePending.isFetching || !activePending.isError);

  const reading = isPreview
    ? null
    : ((infinite ? infiniteSearch.data?.pages[0]?.search : search.data?.search) ?? null);

  return {
    products,
    reading: tooShort ? null : reading,
    total: pagination?.total ?? 0,
    totalPages: pagination?.totalPages ?? 1,
    tooShort: tooShort && !previewWhenEmpty,
    isPreview,
    isLoading:
      (!market && (isPreview || !tooShort)) ||
      (activePending.isLoading && (isPreview || !tooShort)),
    isFetching: activePending.isFetching,
    isSearching: searching,
    isSettled: !tooShort && answered,
    isFetchingNextPage: infiniteSearch.isFetchingNextPage,
    hasNextPage: Boolean(infinite && infiniteSearch.hasNextPage),
    fetchNextPage,
    isError: activePending.isError,
    refetch: () => void activePending.refetch(),
  };
}

export { CATALOG_PAGE_SIZE };
