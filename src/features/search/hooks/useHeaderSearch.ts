"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { localizeHref } from "@/lib/i18n/localePath";
import { trackSearchResultClicked, trackSearchResultsViewed } from "@/lib/analytics/siteEvents";
import { uuidv4 } from "@/lib/analytics/tracker";
import { useUiStore } from "@/stores/useUiStore";
import type { SearchSuggestResult } from "@/features/catalog/api/catalog.service";
import type { ProductSummary } from "@/features/catalog/types/product";
import { searchNamedHref, type SearchNamed } from "../api/searchReading";
import { rememberSearchQuery } from "../utils/recentSearches";
import { SEARCH_MIN_QUERY_LENGTH } from "../constants";
import { useSearchSuggest } from "./useSearchSuggest";

/**
 * A pick from the suggestions counts as a search (the reports' "searches with a click"), with the
 * product picked as its clicked result. Showing suggestions alone counts nothing.
 *
 * It reports the answer the pick was made from: that answer's words with that answer's count. What is
 * typed may already be other words, whose count is not known. With no answer on screen (still
 * searching, or the search failed) there is no search to report, and never one with 0 results.
 */
export function trackSuggestionPick(
  answer: Pick<SearchSuggestResult, "query" | "total"> | null,
  product?: { item: ProductSummary; position: number },
): void {
  if (!answer) return;
  const searchId = uuidv4();
  trackSearchResultsViewed(searchId, answer.query, answer.total);
  if (product) trackSearchResultClicked(searchId, product.item, product.position);
}

/**
 * The header search dialog: open state (shared store), the typed query, live suggestions (products,
 * completions, and the collections, scent families and notes the words name: SEARCH-ENT), and where
 * Enter or a pick goes. The query clears whenever the dialog closes.
 */
export function useHeaderSearch({ limit }: { limit: number }) {
  const open = useUiStore((s) => s.searchOpen);
  const setOpen = useUiStore((s) => s.setSearchOpen);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const router = useRouter();
  const pathname = usePathname() || "/";

  const suggest = useSearchSuggest(query, { limit, enabled: open });
  const data = suggest.data;
  const hits = data?.products ?? [];
  const total = Math.max(data?.total ?? 0, hits.length);

  // Clear the search when the dialog closes (it can be closed from the store
  // elsewhere), adjusting state during render instead of in an effect.
  const [lastOpen, setLastOpen] = useState(open);
  if (lastOpen !== open) {
    setLastOpen(open);
    if (!open) {
      setQuery("");
      setActiveIndex(-1);
    }
  }

  function remember(next: string = query) {
    const q = next.trim();
    if (q.length >= SEARCH_MIN_QUERY_LENGTH) rememberSearchQuery(q);
  }

  /** The results page for the typed query, or for `next` (a recent search or a completion). */
  function goToResults(next?: string) {
    const q = (next ?? query).trim();
    remember(q);
    setOpen(false);
    router.push(localizeHref(q ? `/search?q=${encodeURIComponent(q)}` : "/search", pathname));
  }

  function goToHit(index: number) {
    const hit = hits[index];
    remember();
    if (!hit) {
      goToResults();
      return;
    }
    trackSuggestionPick(data, { item: hit, position: index + 1 });
    setOpen(false);
    router.push(localizeHref(`/products/${hit.slug}`, pathname));
  }

  /** A collection, family or note the words name. */
  function goToNamed(named: SearchNamed) {
    remember();
    trackSuggestionPick(data);
    setOpen(false);
    router.push(localizeHref(searchNamedHref(named), pathname));
  }

  return {
    open,
    setOpen,
    query,
    setQuery,
    activeIndex,
    setActiveIndex,
    hits,
    search: { total },
    /** A place outside this hook (the market's own menu) picked while these suggestions are shown. */
    trackPlacePick: () => trackSuggestionPick(data),
    /** Ways to finish the words, the corrected spelling and what the words name. */
    completions: data?.completions ?? [],
    named: data?.reading.named ?? [],
    reading: data?.reading ?? null,
    hasQuery: query.trim().length > 0,
    /** The typed query's answer is on its way: show progress, never "no matches" (UAE-G830). */
    searching: suggest.isSearching,
    /** The server answered exactly what is typed with no product. */
    noMatches: suggest.isSettled && hits.length === 0,
    /** The search could not be done: say so, not nothing. */
    failed: suggest.isError && hits.length === 0,
    goToResults,
    goToHit,
    goToNamed,
  };
}
