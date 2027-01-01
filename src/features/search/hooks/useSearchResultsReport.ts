"use client";

import { useCallback, useEffect, useRef } from "react";
import { trackSearchResultClicked, trackSearchResultsViewed } from "@/lib/analytics/siteEvents";
import { uuidv4 } from "@/lib/analytics/tracker";
import { useAdSearch } from "@/lib/analytics/useAdEvents";
import type { CatalogSearchState } from "./useCatalogSearch";

/** What Google's list events call the results page, in every language. */
export const SEARCH_LIST = { id: "search_results" };

/**
 * The results page's search reports, for both brands: one search per query shown, with its own
 * result count (searches without a result included), and the ad networks' search event beside it.
 * The next page of results or another sort order is the same search.
 *
 * Reported only once the answer on screen belongs to the words (`isSettled`): until the next answer
 * arrives the page still shows the previous search's products, whose count is not this search's.
 *
 * Returns the report of a click on a result. While the next search is on its way the products shown,
 * and so the click, belong to the search reported last.
 */
export function useSearchResultsReport(
  query: string,
  { isSettled, total }: Pick<CatalogSearchState, "isSettled" | "total">,
): (product: Parameters<typeof trackSearchResultClicked>[1], position: number) => void {
  const words = query.trim();
  const reported = useRef<{ query: string; id: string } | null>(null);
  useEffect(() => {
    if (!isSettled || reported.current?.query === words) return;
    reported.current = { query: words, id: uuidv4() };
    trackSearchResultsViewed(reported.current.id, words, total);
  }, [words, isSettled, total]);
  useAdSearch(isSettled ? words : null);

  return useCallback((product, position) => {
    if (reported.current) trackSearchResultClicked(reported.current.id, product, position);
  }, []);
}
