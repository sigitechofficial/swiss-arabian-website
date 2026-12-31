"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { accountStopBtn } from "../constants/accountForm";
import { useSearchAlerts } from "../hooks/useSearchAlerts";
import { AccountPrefBlock } from "./AccountPrefBlock";

/** "Search alerts": the searches the shopper asked to be emailed about. No section without one. */
export function AccountSearchAlertsSection() {
  const t = useShopCopy();
  const { rows, stopping, stop } = useSearchAlerts();
  if (rows.length === 0) return null;

  return (
    <AccountPrefBlock title={t("searchAlertsTitle")}>
      <p className="max-w-[660px] text-caption text-sa-secondary">{t("searchAlertsBody")}</p>
      <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0" data-testid="account-search-alerts">
        {rows.map((row) => (
          <li
            key={row.id}
            className="flex items-center gap-4 rounded-lg border border-sa-border bg-white p-3 dark:bg-page"
          >
            <div className="min-w-0 flex-1">
              <p className="m-0 text-label font-semibold text-sa-primary">{row.asked}</p>
              <p className="m-0 mt-1 text-caption text-sa-secondary">{row.state}</p>
            </div>
            <button
              type="button"
              className={accountStopBtn}
              disabled={stopping}
              onClick={() => stop(row.id)}
              aria-label={row.stopLabel}
            >
              {t("searchAlertsStop")}
            </button>
          </li>
        ))}
      </ul>
    </AccountPrefBlock>
  );
}
