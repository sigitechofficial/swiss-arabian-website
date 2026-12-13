"use client";

import { useMemo, useState } from "react";
import type { MessageKey } from "@/lib/i18n/messages";
import { useHydrated } from "@/hooks/useHydrated";
import { useCustomerExchangesFeed, useCustomerReturnsFeed } from "./useAfterSales";
import { hasExchangePaymentReturn } from "../utils/exchangeMoney";
import type { StorefrontExchangeSummaryView, StorefrontReturnSummaryView } from "../types/afterSales";

export type AfterSalesListKind = "all" | "returns" | "exchanges";

export type AfterSalesListRow =
  | { type: "return"; key: string; createdAt: string; item: StorefrontReturnSummaryView }
  | { type: "exchange"; key: string; createdAt: string; item: StorefrontExchangeSummaryView };

export const AFTER_SALES_KIND_FILTERS: { value: AfterSalesListKind; label: MessageKey }[] = [
  { value: "all", label: "payments.filter.all" },
  { value: "returns", label: "afterSales.returns" },
  { value: "exchanges", label: "afterSales.exchanges" },
];

export const AFTER_SALES_STATUS_FILTERS: { value: string | null; label: MessageKey }[] = [
  { value: null, label: "afterSales.filter.anyStatus" },
  { value: "REQUESTED", label: "afterSales.status.requested" },
  { value: "PENDING_REVIEW", label: "afterSales.status.pendingReview" },
  { value: "APPROVED", label: "afterSales.status.approved" },
  { value: "REJECTED", label: "afterSales.status.rejected" },
];

const time = (iso: string) => {
  const at = Date.parse(iso);
  return Number.isFinite(at) ? at : 0;
};

/**
 * Rows of several newest-first feeds, newest first, without a row out of place (D149): a feed with
 * more pages may still hold rows newer than another feed's oldest loaded row, so only rows at or
 * after the newest "loaded up to" time of the feeds with more pages are shown; "Load more" fetches
 * those feeds and the rest follow.
 */
export function mergeNewestFirst(
  feeds: { rows: AfterSalesListRow[]; hasMore: boolean }[],
): AfterSalesListRow[] {
  const rows = feeds.flatMap((feed) => feed.rows).sort((a, b) => time(b.createdAt) - time(a.createdAt));
  const frontiers = feeds
    .filter((feed) => feed.hasMore && feed.rows.length > 0)
    .map((feed) => Math.min(...feed.rows.map((row) => time(row.createdAt))));
  if (!frontiers.length) return rows;
  const cutoff = Math.max(...frontiers);
  return rows.filter((row) => time(row.createdAt) >= cutoff);
}

/**
 * The account's returns and exchanges list, both brands (D149): one model so neither brand hides a
 * kind. It opens on all requests, newest first (on Exchanges when back from paying an exchange
 * difference); kind and status filters; the empty text names what the filters show.
 */
export function useAfterSalesList() {
  const [chosenKind, setKind] = useState<AfterSalesListKind | null>(null);
  const hydrated = useHydrated();
  const returningFromPayment = hydrated && hasExchangePaymentReturn(window.location.search);
  const kind: AfterSalesListKind = chosenKind ?? (returningFromPayment ? "exchanges" : "all");
  const [status, setStatus] = useState<string | null>(null);
  const returns = useCustomerReturnsFeed(status);
  const exchanges = useCustomerExchangesFeed(status);

  const returnRows = useMemo<AfterSalesListRow[]>(
    () =>
      (returns.data?.pages.flatMap((page) => page.items) ?? []).map((item) => ({
        type: "return" as const,
        key: `r-${item.returnRequestId}`,
        createdAt: item.createdAt,
        item,
      })),
    [returns.data],
  );
  const exchangeRows = useMemo<AfterSalesListRow[]>(
    () =>
      (exchanges.data?.pages.flatMap((page) => page.items) ?? []).map((item) => ({
        type: "exchange" as const,
        key: `e-${item.exchangeRequestId}`,
        createdAt: item.createdAt,
        item,
      })),
    [exchanges.data],
  );

  const feeds = kind === "all" ? [returns, exchanges] : kind === "returns" ? [returns] : [exchanges];
  const rows = useMemo(() => {
    if (kind === "returns") return returnRows;
    if (kind === "exchanges") return exchangeRows;
    return mergeNewestFirst([
      { rows: returnRows, hasMore: Boolean(returns.hasNextPage) },
      { rows: exchangeRows, hasMore: Boolean(exchanges.hasNextPage) },
    ]);
  }, [kind, returnRows, exchangeRows, returns.hasNextPage, exchanges.hasNextPage]);

  const emptyKey: MessageKey =
    kind === "returns"
      ? "afterSales.emptyReturns"
      : kind === "exchanges"
        ? "afterSales.emptyExchanges"
        : "afterSales.emptyAll";

  return {
    kind,
    setKind,
    status,
    setStatus,
    rows,
    loading: feeds.some((feed) => feed.isLoading),
    failed: feeds.some((feed) => feed.isError),
    retry: () => feeds.forEach((feed) => void feed.refetch()),
    empty: rows.length === 0 && !feeds.some((feed) => feed.hasNextPage),
    emptyKey,
    hasMore: feeds.some((feed) => feed.hasNextPage),
    loadingMore: feeds.some((feed) => feed.isFetchingNextPage),
    loadMore: () => feeds.forEach((feed) => feed.hasNextPage && void feed.fetchNextPage()),
  };
}
