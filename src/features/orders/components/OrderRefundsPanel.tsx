"use client";

import { AccountStatusPill } from "@/features/account/components/AccountStatus";
import { formatMoney } from "@/lib/format/money";
import type { Translator } from "@/lib/i18n/messages";
import { workingDaysText } from "@/lib/format/deliveryDays";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { titleWords } from "@/lib/i18n/wordCase";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import {
  accountPanel,
  accountPanelBody,
  accountPanelHead,
  accountPanelTitle,
  orderFactLabel,
} from "@/styles/accountChrome";
import {
  refundHeadlineAmount,
  refundPartText,
  refundStateDisplay,
  type CustomerRefund,
} from "../utils/orderRefunds";
import { formatOrderDate } from "../utils/orderStatus";

/** One refund: amount, state, where each share goes back, and its reference. */
function RefundEntry({
  refund,
  currency,
  t,
  locale,
  timeZone,
}: {
  refund: CustomerRefund;
  currency: string;
  t: Translator;
  locale: string;
  timeZone: string;
}) {
  const { label, note, tone } = refundStateDisplay(
    refund.state,
    t,
    refund.parts,
    refund.refundDays && workingDaysText(refund.refundDays, locale, t),
  );
  const amount = refundHeadlineAmount(refund);
  const refundCurrency = refund.currency ?? currency;
  const date =
    refund.state === "completed" && refund.completedAt
      ? t("orders.refund.completedOn", { date: formatOrderDate(refund.completedAt, { timeZone, locale }) })
      : refund.requestedAt
        ? t("orders.refund.requestedOn", { date: formatOrderDate(refund.requestedAt, { timeZone, locale }) })
        : null;
  return (
    <li className="grid gap-2 border-b border-[var(--line)] pb-4 last:border-b-0 last:pb-0 text-label leading-relaxed text-sa-primary">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {amount ? (
          <p className="m-0 font-semibold" dir="ltr">
            {formatMoney(Number(amount), refundCurrency)}
          </p>
        ) : null}
        <AccountStatusPill label={label} tone={tone} />
      </div>
      {refund.items.length > 0 ? (
        <ul className="m-0 grid list-none gap-1 p-0">
          {refund.items.map((item, index) => (
            <li key={index} className="min-w-0 break-words">
              <bdi>{item.quantity} ×</bdi> <bdi>{titleWords(item.name)}</bdi>
            </li>
          ))}
        </ul>
      ) : null}
      {refund.parts.length > 0 ? (
        <div>
          <p className={`${orderFactLabel} m-0`}>{t("orders.refund.goesTo")}</p>
          <ul className="m-0 mt-1 grid list-none gap-1.5 p-0">
            {refund.parts.map((part, index) => (
              <li key={`${part.type}-${index}`} className="flex items-start justify-between gap-3">
                <span className="min-w-0 break-words">{refundPartText(part, refundCurrency, t)}</span>
                <span
                  className={`shrink-0 text-caption ${part.state === "done" ? "font-semibold text-[var(--sa-action-success)]" : "text-sa-muted"}`}
                >
                  {part.state === "done" ? t("orders.refund.part.done") : t("orders.refund.part.pending")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className="m-0 text-sa-secondary">{note}</p>
      {refund.refundNumber || date ? (
        <p className="m-0 text-caption text-sa-muted">
          {[refund.refundNumber ? t("orders.reference", { id: refund.refundNumber }) : null, date]
            .filter(Boolean)
            .join(" · ")}
        </p>
      ) : null}
    </li>
  );
}

/** The order's refunds, on the account order page and on order tracking; nothing without refunds. */
export function OrderRefundsPanel({ refunds, currency }: { refunds: CustomerRefund[]; currency: string }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  if (refunds.length === 0) return null;
  return (
    <section className={accountPanel}>
      <header className={accountPanelHead}>
        <h2 className={accountPanelTitle}>{t("orders.refunds")}</h2>
      </header>
      <div className={accountPanelBody}>
        <ul className="m-0 grid list-none gap-4 p-0">
          {refunds.map((refund, index) => (
            <RefundEntry
              key={refund.refundId ?? `refund-${index}`}
              refund={refund}
              currency={currency}
              t={t}
              locale={locale}
              timeZone={timeZone}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
