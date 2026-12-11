"use client";

import { useMemo, useState } from "react";
import { PageLoading } from "@/components/ui";
import type { MessageKey } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AccountPageShell } from "@/features/account/components/AccountPageShell";
import { AccountPageTitle } from "@/features/account/components/AccountPageTitle";
import { accountContainer } from "@/features/account/constants/accountLayout";
import {
  useCustomerExchangesFeed,
  useCustomerReturnsFeed,
} from "../hooks/useAfterSales";
import {
  ExchangeRequestCard,
  ReturnRequestCard,
} from "./AfterSalesRequestCards";
import { useHydrated } from "@/hooks/useHydrated";
import { hasExchangePaymentReturn } from "../utils/exchangeMoney";
import { tapArea } from "@/styles/tapArea";

const KIND_TABS: { value: "returns" | "exchanges"; label: MessageKey }[] = [
  { value: "returns", label: "afterSales.returns" },
  { value: "exchanges", label: "afterSales.exchanges" },
];

const STATUS_FILTERS: { value: string | null; label: MessageKey }[] = [
  { value: null, label: "payments.filter.all" },
  { value: "REQUESTED", label: "afterSales.status.requested" },
  { value: "PENDING_REVIEW", label: "afterSales.status.pendingReview" },
  { value: "APPROVED", label: "afterSales.status.approved" },
  { value: "REJECTED", label: "afterSales.status.rejected" },
];

export function AccountAfterSalesPageView() {
  const t = useShopCopy();
  const [chosenKind, setKind] = useState<"returns" | "exchanges" | null>(null);
  // Back from paying an exchange difference: open Exchanges so the result shows.
  const hydrated = useHydrated();
  const returningFromPayment = hydrated && hasExchangePaymentReturn(window.location.search);
  const [openedForPayment, setOpenedForPayment] = useState(false);
  if (returningFromPayment && !openedForPayment) setOpenedForPayment(true);
  const kind = chosenKind ?? (openedForPayment ? "exchanges" : "returns");
  const [status, setStatus] = useState<string | null>(null);
  const returns = useCustomerReturnsFeed(status);
  const exchanges = useCustomerExchangesFeed(status);

  const returnItems = useMemo(
    () => returns.data?.pages.flatMap((page) => page.items) ?? [],
    [returns.data],
  );
  const exchangeItems = useMemo(
    () => exchanges.data?.pages.flatMap((page) => page.items) ?? [],
    [exchanges.data],
  );

  const feed = kind === "returns" ? returns : exchanges;
  const items = kind === "returns" ? returnItems : exchangeItems;
  const emptyCopy =
    kind === "returns"
      ? t("afterSales.emptyReturns")
      : t("afterSales.emptyExchanges");

  return (
    <AccountPageShell>
      <AccountPageTitle
        title={t("pages.title.returns")}
        subtitle={t("afterSales.subtitle")}
      />

      <div className={`${accountContainer} pb-16`}>
        <div className="mb-4 flex flex-wrap gap-2">
          {KIND_TABS.map((tab) => {
            const active = kind === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setKind(tab.value)}
                className={`rounded-full px-3.5 py-1.5 text-label font-semibold ${
                  active
                    ? "bg-terra text-white"
                    : "border border-sa-border text-sa-secondary hover:border-terra hover:text-terra"
                }`}
              >
                {t(tab.label)}
              </button>
            );
          })}
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {STATUS_FILTERS.map((filter) => {
            const active = status === filter.value;
            return (
              <button
                key={filter.label}
                type="button"
                onClick={() => setStatus(filter.value)}
                className={`rounded-full px-3.5 py-1.5 text-label font-semibold ${
                  active
                    ? "bg-sa-primary text-white dark:bg-white dark:text-sa-primary"
                    : "border border-sa-border text-sa-secondary hover:border-terra hover:text-terra"
                }`}
              >
                {t(filter.label)}
              </button>
            );
          })}
        </div>

        {feed.isLoading ? <PageLoading shape="list" label={t("loadingLabel.page")} /> : null}
        {feed.isError ? (
          <p className="text-body-sm text-sa-muted">
            {t("afterSales.loadFailed")}
          </p>
        ) : null}
        {!feed.isLoading && !feed.isError && items.length === 0 ? (
          <p className="text-body-sm text-sa-muted">{emptyCopy}</p>
        ) : null}

        <div className="flex flex-col gap-4">
          {kind === "returns"
            ? returnItems.map((item) => (
                <ReturnRequestCard key={item.returnRequestId} item={item} />
              ))
            : exchangeItems.map((item) => (
                <ExchangeRequestCard
                  key={item.exchangeRequestId}
                  item={item}
                />
              ))}
        </div>

        {feed.hasNextPage ? (
          <button
            type="button"
            className={`${tapArea} mt-6 text-label font-semibold text-terra hover:underline`}
            onClick={() => feed.fetchNextPage()}
            disabled={feed.isFetchingNextPage}
          >
            {feed.isFetchingNextPage ? t("loadingLabel.page") : t("myReviews.loadMore")}
          </button>
        ) : null}
      </div>
    </AccountPageShell>
  );
}
