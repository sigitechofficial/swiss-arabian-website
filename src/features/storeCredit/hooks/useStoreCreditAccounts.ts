"use client";

import { formatMoney } from "@/lib/format/money";
import { formatMarketDate } from "@/lib/format/marketDate";
import { intlLocale } from "@/lib/i18n/locales";
import type { Translator } from "@/lib/i18n/messages";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useApiQuery } from "@/lib/api/queryHooks";
import { useMarketNameByCode } from "@/features/markets/hooks/useMarketNameByCode";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { getMyStoreCredit } from "../api/storeCredit.service";
import type { StoreCreditAccount } from "../types/storeCredit";

/** The latest movements shown on the account page. */
const MOVEMENTS_SHOWN = 5;

function movementText(row: StoreCreditAccount["movements"][number], t: Translator): string {
  switch (row.event) {
    case "ORDER_PAYMENT":
      return row.orderNumber
        ? t("storeCredit.move.usedOnOrder", { order: row.orderNumber })
        : t("storeCredit.move.used");
    case "ORDER_REFUND":
      return row.orderNumber
        ? t("storeCredit.move.refundOfOrder", { order: row.orderNumber })
        : t("storeCredit.move.refund");
    case "ORDER_CANCELLATION":
      return row.orderNumber
        ? t("storeCredit.move.orderCancelled", { order: row.orderNumber })
        : t("storeCredit.move.returned");
    case "EXPIRATION":
      return t("storeCredit.move.expired");
    default:
      return Number(row.amount) < 0 ? t("storeCredit.move.removed") : t("storeCredit.move.added");
  }
}

/**
 * The shopper's store credit as both brands' account pages show it: a balance per market, when parts
 * of it end, and what happened to it. Empty for a shopper who never had any (nothing is shown).
 */
export function useStoreCreditAccounts() {
  const t = useShopCopy();
  const locale = useShopLocale();
  const marketName = useMarketNameByCode();
  const marketTimeZone = useMarketTimeZone();
  const { data } = useApiQuery(["store-credit"], getMyStoreCredit, { staleTime: 0 });
  return (data?.accounts ?? []).map((account) => {
    const money = (amount: string) => formatMoney(Number(amount), account.currencyCode);
    // The dates are days of the market the credit is for.
    const day = (value: string) =>
      formatMarketDate(value, intlLocale(locale), account.timeZone ?? marketTimeZone, { dateStyle: "medium" });
    return {
      key: `${account.marketCode}-${account.currencyCode}`,
      balance: money(account.balance),
      // Nothing to use, nothing to say about where.
      scope: Number(account.balance) > 0 ? t("storeCredit.onlyIn", { market: marketName(account.marketCode, account.marketName) }) : null,
      expiring: account.expiring.map((part) => ({
        key: `${part.expiresAt}-${part.amount}`,
        text: t("storeCredit.endsOn", { amount: money(part.amount), date: day(part.expiresAt) }),
      })),
      movements: account.movements.slice(0, MOVEMENTS_SHOWN).map((row) => ({
        key: row.id,
        text: movementText(row, t),
        date: day(row.createdAt),
        amount: `${Number(row.amount) < 0 ? "−" : "+"}${formatMoney(Math.abs(Number(row.amount)), account.currencyCode)}`,
      })),
    };
  });
}
