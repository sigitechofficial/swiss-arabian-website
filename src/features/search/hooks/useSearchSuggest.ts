"use client";

import { useQuery } from "@tanstack/react-query";
import { catalogKeys, fetchSearchSuggest, type SearchSuggestResult } from "@/features/catalog/api/catalog.service";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { useDebounce } from "@/hooks/useDebounce";
import { SEARCH_MIN_QUERY_LENGTH, SEARCH_SUGGEST_DEBOUNCE_MS } from "../constants";

export type SearchSuggestState = {
  /** The server's suggestions for exactly what is typed, or the previous ones while the next are on their way. */
  data: SearchSuggestResult | null;
  /** What is typed has not reached its answer yet (debounce or request): never say "no matches" then. */
  isSearching: boolean;
  /** The suggestions shown are the answer to exactly what is typed. */
  isSettled: boolean;
  isError: boolean;
};

/**
 * What the search field offers while a shopper types (SEARCH-ENT): products, completions and the
 * collections, families and notes the words name, from one server call. Debounced; an answer for
 * older text never replaces a newer one (each text has its own query key, and the request of a
 * replaced text is cancelled).
 */
export function useSearchSuggest(rawQuery: string, options: { limit?: number; enabled?: boolean } = {}): SearchSuggestState {
  const market = useSelectedCatalogMarket();
  const zoneCode = market?.zoneCode ?? "";
  const limit = options.limit ?? 6;
  const typed = rawQuery.trim();
  const query = useDebounce(typed, SEARCH_SUGGEST_DEBOUNCE_MS).trim();
  const enabled = (options.enabled ?? true) && Boolean(market) && query.length >= SEARCH_MIN_QUERY_LENGTH;

  const suggest = useQuery({
    queryKey: [...catalogKeys.suggest(query, zoneCode, limit), market?.salesChannelCode ?? ""],
    queryFn: ({ signal }) => fetchSearchSuggest(zoneCode, { q: query, limit, context: market, signal }),
    enabled,
    staleTime: 60_000,
    // A server restarting or a dropped connection: tried again quickly, so the same text is not left on an error.
    retry: 2,
    retryDelay: (attempt) => 300 * (attempt + 1),
    // The last answer stays while the next text is on its way (same market only: the key holds it).
    placeholderData: (previous, previousQuery) => {
      const key = previousQuery?.queryKey ?? [];
      return key.includes(zoneCode) ? previous : undefined;
    },
  });

  const long = typed.length >= SEARCH_MIN_QUERY_LENGTH;
  const searching = long && (typed !== query || !market || suggest.isFetching || suggest.isPending);
  return {
    data: long ? (suggest.data ?? null) : null,
    isSearching: searching,
    isSettled: long && !searching && suggest.isSuccess && !suggest.isPlaceholderData,
    isError: long && suggest.isError && !searching,
  };
}
