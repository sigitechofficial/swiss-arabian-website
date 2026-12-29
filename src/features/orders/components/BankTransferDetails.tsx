"use client";

import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { orderDetailText, orderFactLabel } from "@/styles/accountChrome";
import { bankTransferIntro, bankTransferRows, type BankTransfer } from "../utils/bankTransfer";

/** Where to send the money, how much and by when: the inside of a card (thank-you, order and tracking page). */
export function BankTransferDetails({ transfer }: { transfer: BankTransfer }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  return (
    <>
      <p className={orderDetailText}>{bankTransferIntro(transfer, t, locale)}</p>
      <dl className="mt-4 mb-0 grid gap-x-8 sm:grid-cols-2">
        {bankTransferRows(transfer, locale).map((row) => (
          <div key={row.key} className="min-w-0 border-t border-[var(--line,#d9ccb4)] py-3 text-caption">
            <dt className={orderFactLabel}>{t(row.key)}</dt>
            <dd className={`${orderDetailText} m-0 break-words font-medium text-[var(--ink,#241f1b)]!`}>
              <bdi dir={row.ltr ? "ltr" : undefined}>{row.value}</bdi>
            </dd>
          </div>
        ))}
      </dl>
      {transfer.note ? (
        <p className={`${orderDetailText} mt-3 whitespace-pre-line`}>
          <bdi>{transfer.note}</bdi>
        </p>
      ) : null}
    </>
  );
}
