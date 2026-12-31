"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/Toaster";
import { cancelSearchWish, listSearchWishes } from "@/features/search/api/searchWishes.service";
import { useApiMutation, useApiQuery } from "@/lib/api/queryHooks";
import { intlLocale } from "@/lib/i18n/locales";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { customerAccountKeys } from "../api/customerAccount.keys";

export type SearchAlertRow = { id: string; asked: string; state: string; stopLabel: string };

/**
 * The shopper's search alerts ("Tell me when you have it") as rows to draw, and stopping one, for every
 * brand. The words of a search are never stored, so a row is known by its dates.
 */
export function useSearchAlerts() {
  const queryClient = useQueryClient();
  const t = useShopCopy();
  const locale = useShopLocale();
  const list = useApiQuery(customerAccountKeys.searchAlerts(), listSearchWishes);
  const failed = () => toast(t("searchAlertsError"), "error");
  const cancel = useApiMutation((id: string) => cancelSearchWish(id), {
    onSuccess: async ({ ok }) => {
      await queryClient.invalidateQueries({ queryKey: customerAccountKeys.searchAlerts() });
      if (ok) toast(t("searchAlertsStopped"), "success");
      else failed();
    },
    onError: failed,
  });

  const day = new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "long", year: "numeric" });
  const rows: SearchAlertRow[] = (list.data?.items ?? []).map((item) => {
    const date = day.format(new Date(item.askedAt));
    return {
      id: item.id,
      asked: t("searchAlertsAsked", { date }),
      state: item.found
        ? t("searchAlertsFound")
        : t("searchAlertsUntil", { date: day.format(new Date(item.expiresAt)) }),
      stopLabel: t("searchAlertsStopNamed", { date }),
    };
  });

  return { rows, stopping: cancel.isPending, stop: (id: string) => cancel.mutate(id) };
}
