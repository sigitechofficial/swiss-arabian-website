"use client";

import { PageLoading } from "@/components/ui";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AccountPageShell } from "@/features/account/components/AccountPageShell";
import { AccountPageTitle } from "@/features/account/components/AccountPageTitle";
import { accountContainer } from "@/features/account/constants/accountLayout";
import {
  AFTER_SALES_KIND_FILTERS,
  AFTER_SALES_STATUS_FILTERS,
  useAfterSalesList,
} from "../hooks/useAfterSalesList";
import {
  ExchangeRequestCard,
  ReturnRequestCard,
} from "./AfterSalesRequestCards";
import { accountButtonOutline, accountChip } from "@/styles/accountChrome";

export function AccountAfterSalesPageView() {
  const t = useShopCopy();
  const list = useAfterSalesList();

  return (
    <AccountPageShell>
      <AccountPageTitle
        title={t("pages.title.returns")}
        subtitle={t("afterSales.subtitle")}
      />

      <div className={`${accountContainer} pb-16`}>
        <div className="mb-3 flex flex-wrap gap-2">
          {AFTER_SALES_KIND_FILTERS.map((tab) => {
            const active = list.kind === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => list.setKind(tab.value)}
                className={accountChip}
              >
                {t(tab.label)}
              </button>
            );
          })}
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {AFTER_SALES_STATUS_FILTERS.map((filter) => {
            const active = list.status === filter.value;
            return (
              <button
                key={filter.label}
                type="button"
                aria-pressed={active}
                onClick={() => list.setStatus(filter.value)}
                className={accountChip}
              >
                {t(filter.label)}
              </button>
            );
          })}
        </div>

        {list.loading ? <PageLoading shape="list" label={t("loadingLabel.page")} /> : null}
        {list.failed ? (
          <p className="text-body-sm text-sa-muted">
            {t("afterSales.loadFailed")}
          </p>
        ) : null}
        {!list.loading && !list.failed && list.empty ? (
          <p className="text-body-sm text-sa-muted">{t(list.emptyKey)}</p>
        ) : null}

        <div className="flex flex-col gap-3">
          {list.rows.map((row) =>
            row.type === "return" ? (
              <ReturnRequestCard key={row.key} item={row.item} />
            ) : (
              <ExchangeRequestCard key={row.key} item={row.item} />
            ),
          )}
        </div>

        {list.hasMore ? (
          <button
            type="button"
            className={`${accountButtonOutline} mt-4`}
            onClick={list.loadMore}
            disabled={list.loadingMore}
          >
            {list.loadingMore ? t("loadingLabel.page") : t("myReviews.loadMore")}
          </button>
        ) : null}
      </div>
    </AccountPageShell>
  );
}
