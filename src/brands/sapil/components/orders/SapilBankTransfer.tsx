"use client";

import { bankTransferIntro, bankTransferRows, type BankTransfer } from "@/features/orders/utils/bankTransfer";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/** Where to send the money, how much and by when (thank-you, order and tracking page). */
export function SapilBankTransfer({ transfer }: { transfer: BankTransfer | null | undefined }) {
  // The shared wording, the same as on Swiss Arabian and in the email.
  const shop = useShopCopy();
  const locale = useShopLocale();
  if (!transfer) return null;
  return (
    <section
      aria-labelledby="bank-transfer"
      className="bg-sapil-white rounded-[24px] py-[24px] px-[26px] mb-[20px] text-[15px] leading-[1.55] max-900:p-[20px]"
    >
      <h2 id="bank-transfer" className="text-[24px] leading-[1.2] mb-[8px]">
        {shop("orders.bankTransfer.title")}
      </h2>
      <p className="text-sapil-ink-2 max-w-[70ch]">{bankTransferIntro(transfer, shop, locale)}</p>
      <dl className="mt-[14px] grid grid-cols-2 gap-x-[32px] max-900:grid-cols-1">
        {bankTransferRows(transfer, locale).map((row) => (
          <div key={row.key} className="min-w-0 py-[12px] border-t border-sapil-line">
            <dt className="text-[13px] text-sapil-muted">{shop(row.key)}</dt>
            <dd className="font-[600] break-words">
              <bdi dir={row.ltr ? "ltr" : undefined}>{row.value}</bdi>
            </dd>
          </div>
        ))}
      </dl>
      {transfer.note ? (
        <p className="mt-[10px] text-[14px] text-sapil-ink-2 whitespace-pre-line">
          <bdi>{transfer.note}</bdi>
        </p>
      ) : null}
    </section>
  );
}
