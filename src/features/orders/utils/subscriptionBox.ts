import type { Translator } from "@/lib/i18n/messages";
import { monthNameOf } from "@/features/subscriptions/utils/subscriptionMonthlyTracker";

/** The subscription a box order belongs to (backend `subscription` on orders; D51). */
export type OrderSubscriptionLink = {
  subscriptionId: string;
  planName: string;
  cycleNumber: number;
  periodStart: string | null;
  timeZone: string | null;
};

/** The box's month in the market's time zone ("January"), or null when the order doesn't know it. */
export function subscriptionBoxMonth(link: OrderSubscriptionLink, locale: string): string | null {
  return link.periodStart ? monthNameOf(link.periodStart, locale, link.timeZone ?? "UTC") : null;
}

/** "Scent Club Plus · January box" (or "Scent Club Plus · box 2" when the month isn't known). */
export function subscriptionBoxLine(link: OrderSubscriptionLink, t: Translator, locale: string): string {
  const month = subscriptionBoxMonth(link, locale);
  return month
    ? t("orders.subBox.line", { plan: link.planName, month })
    : t("orders.subBox.lineNumber", { plan: link.planName, number: link.cycleNumber });
}

export function subscriptionHref(link: OrderSubscriptionLink): string {
  return `/account/subscription/${encodeURIComponent(link.subscriptionId)}`;
}
