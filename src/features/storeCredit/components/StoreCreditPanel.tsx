"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { accountPanel, accountPanelBody, accountPanelHead, accountPanelTitle } from "@/styles/accountChrome";
import { useStoreCreditAccounts } from "../hooks/useStoreCreditAccounts";

/** My Account: the shopper's store credit. Not on the page for a shopper who never had any. */
export function StoreCreditPanel() {
  const t = useShopCopy();
  const accounts = useStoreCreditAccounts();
  if (accounts.length === 0) return null;
  return (
    <section className={accountPanel} aria-labelledby="account-store-credit">
      <header className={accountPanelHead}>
        <h2 className={accountPanelTitle} id="account-store-credit">
          {t("storeCredit.title")}
        </h2>
      </header>
      {accounts.map((account) => (
        <div className={`${accountPanelBody} border-b border-[var(--line)] last:border-b-0`} key={account.key}>
          <p className="m-0 text-title font-semibold text-[var(--ink)] tabular-nums">
            <bdi>{account.balance}</bdi>
          </p>
          {account.scope ? <p className="m-0 mt-1 text-label text-[var(--ink-2)]">{account.scope}</p> : null}
          {account.expiring.map((part) => (
            <p className="m-0 mt-1 text-label text-[var(--ink-2)]" key={part.key}>
              {part.text}
            </p>
          ))}
          {account.movements.length ? (
            <ul className="m-0 mt-4 list-none p-0" aria-label={t("storeCredit.history")}>
              {account.movements.map((row) => (
                <li
                  className="flex items-start justify-between gap-4 border-t border-[var(--line)] py-2.5 text-label"
                  key={row.key}
                >
                  <span className="min-w-0">
                    <span className="block text-[var(--ink)]">{row.text}</span>
                    <span className="block text-caption text-[var(--ink-2)]">{row.date}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-[var(--ink)] tabular-nums" dir="ltr">
                    {row.amount}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ))}
    </section>
  );
}
