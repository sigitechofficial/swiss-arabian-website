"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import type { Translator } from "@/lib/i18n/messages";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { formatOrderDate } from "@/features/orders/utils/orderStatus";
import type { SubscriptionDetail } from "../types/subscription.types";
import {
  monthsFromAgreement,
  TRACKER_DELIVERY_LABEL,
  TRACKER_PAYMENT_LABEL,
  type SubscriptionCycleSnapshot,
  type SubscriptionMonthRow,
} from "../utils/subscriptionMonthlyTracker";
import { MediaImage } from "@/components/ui/MediaImage";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";

function monthStatusChip(row: SubscriptionMonthRow, t: Translator): { label: string; className: string } {
  if (row.payment === "SKIPPED") return { label: t("subs.text.skipped"), className: "bg-[#F3EEE6] text-[#6E5A50]" };
  if (row.payment === "PAUSED") return { label: t("subs.text.pausedMonth"), className: "bg-[#F3EEE6] text-[#6E5A50]" };
  if (row.delivery === "DELIVERED") return { label: t("subs.text.delivered"), className: "bg-[#E3F1E6] text-[#1F5B30]" };
  if (row.delivery === "SHIPPED") return { label: t("subs.text.shipped"), className: "bg-[#F6E7D4] text-[#7A4B0B]" };
  if (row.orderNumber) return { label: t("subs.tracker.notDelivered"), className: "bg-[#F6E7D4] text-[#7A4B0B]" };
  if (row.payment !== "UPCOMING") return { label: t(TRACKER_PAYMENT_LABEL[row.payment]), className: "bg-[#F6E7D4] text-[#7A4B0B]" };
  return { label: t("subs.text.upcoming"), className: "bg-[#FBF8F2] text-[#6E5A50]" };
}

/**
 * The month's order line: its number once ordered, "being created" while it's on the way, a note
 * when it's paid without one yet. Nothing for months still to come: they can't have an order, and
 * their "Upcoming" chip and date already say so.
 */
function orderLine(row: SubscriptionMonthRow, t: Translator): string | null {
  if (row.orderNumber) return row.orderNumber;
  if (row.delivery === "ORDER_PENDING") return t(TRACKER_DELIVERY_LABEL.ORDER_PENDING);
  if (row.payment === "PAID") return t("subs.tracker.noReference");
  return null;
}

export function SubscriptionMonthlyTracker({
  detail,
  cycles,
}: {
  detail: Pick<
    SubscriptionDetail,
    "selectionMode" | "status" | "billingEnabled" | "nextBillingAt" | "registeredAt" | "queue" | "surpriseSchedule" | "billingCycles"
  >;
  cycles?: SubscriptionCycleSnapshot[];
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const months = monthsFromAgreement(
    {
      ...detail,
      billingCycles: cycles ?? detail.billingCycles,
    },
    locale,
  );
  const list = (rows: SubscriptionMonthRow[]) => rows.map((row) => row.label).join(t("subs.registered.listSeparator"));

  const delivered = months.filter((row) => row.delivery === "DELIVERED");
  const notDelivered = months.filter((row) => Boolean(row.orderNumber) && row.delivery !== "DELIVERED" && row.delivery !== "SHIPPED");

  return (
    <section className="flex flex-col gap-5 rounded-[20px] border border-[#E6DCCB] bg-white p-6" aria-labelledby="subscription-months">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="subscription-months" className="m-0 text-[22px] font-bold text-[#2B1D17]">{t("subs.tracker.title")}</h2>
          <span className="text-sm text-[#6E5A50]">
            {detail.status === "CANCELLED"
              ? t("subs.detail.monthsPaid", { count: months.filter((row) => row.payment === "PAID").length })
              : t("subs.tracker.paidOfTotal", { paid: months.filter((row) => row.payment === "PAID").length, total: months.filter((row) => row.payment !== "PAUSED").length })}
          </span>
          <span className="text-sm font-medium text-[#2B1D17]">
            {delivered.length ? t("subs.tracker.deliveredList", { months: list(delivered) }) : t("subs.tracker.noneDelivered")}
            {notDelivered.length ? ` · ${t("subs.tracker.notDeliveredList", { months: list(notDelivered) })}` : ""}
          </span>
        </div>
        <div className="flex flex-wrap gap-3.5 text-[13px] text-[#5A463C]">
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#2E7D45]" />{t("subs.text.delivered")}</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#C9842A]" />{t("subs.tracker.notDelivered")}</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full border-2 border-dashed border-[#B9A68F]" />{t("subs.text.upcoming")}</span>
        </div>
      </div>
      <ol className="m-0 grid list-none grid-cols-2 gap-3.5 p-0 sm:grid-cols-4">
        {months.map((row) => {
          const chosen = Boolean(row.fragrance);
          // Paused billing days and skipped months: nothing is charged or sent.
          const idle = row.payment === "PAUSED" || row.payment === "SKIPPED";
          const upNext = !chosen && Boolean(row.billingDate);
          const chip = monthStatusChip(row, t);
          const border = row.delivery === "DELIVERED"
            ? "border-2 border-[#2E7D45]"
            : row.orderNumber
              ? "border-2 border-[#C9842A]"
              : upNext
                ? "border border-[#D9B8AA]"
                : chosen
                  ? "border border-[#E6DCCB]"
                  : "border border-[#EDE4D6]";
          return (
            <li
              key={row.month}
              className={`flex min-w-0 flex-col gap-2.5 rounded-[14px] bg-white p-2.5 ${border}`}
            >
              <div className={`flex aspect-square items-center justify-center overflow-hidden rounded-[10px] ${chosen ? "bg-white" : "border-2 border-dashed border-[#D9CBB6] bg-[#FBF8F2] text-[13px] font-semibold text-[#6E5A50]"}`}>
                {chosen ? (row.imageUrl ? <MediaImage src={row.imageUrl} alt="" width={200} height={200} className="h-full w-full object-contain p-2" /> : <FragranceMark />) : idle ? t(row.payment === "PAUSED" ? "subs.text.pausedMonth" : "subs.text.skipped") : t("subs.tracker.notChosen")}
              </div>
              <div className="flex flex-col gap-1 px-0.5">
                <strong className="text-[15px] font-bold text-[#2B1D17]">{row.label}</strong>
                <span className={`w-fit rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${chip.className}`}>{chip.label}</span>
                <span className="text-xs text-[#6E5A50]">{row.billingDate ? formatOrderDate(row.billingDate, { timeZone, locale }) : ""}</span>
                <span className={`flex min-w-0 items-baseline gap-1 text-[13px] ${chosen ? "font-semibold text-[#2B1D17]" : "text-[#6E5A50]"}`}>
                  <span dir="auto" className={idle ? "min-w-0" : "min-w-0 truncate"} title={row.fragrance ?? undefined}>
                    {row.fragrance ?? (idle ? t("subs.tracker.nothingSent") : t("subs.tracker.notPlanned"))}
                  </span>
                  {row.payment === "FAILED" || row.payment === "ACTION_REQUIRED" ? <span className="shrink-0 font-semibold">{t(TRACKER_PAYMENT_LABEL[row.payment])}</span> : null}
                </span>
                {row.gift ? (
                  <span className="min-w-0 truncate text-xs text-[#5A463C]" dir="auto" title={row.gift}>
                    {t("subs.tracker.freeGift", { name: row.gift })}
                  </span>
                ) : null}
                {idle || !orderLine(row, t) ? null : (
                  <span className="text-xs text-[#6E5A50]">
                    <bdi className="block truncate" title={row.orderNumber ?? undefined}>
                      {orderLine(row, t)}
                    </bdi>
                    {row.trackHref && row.orderId ? (
                      <LocaleLink href={row.trackHref} className="mt-1 inline-block font-semibold text-[#8E4636]">
                        {t("track.trackOrder")}
                      </LocaleLink>
                    ) : null}
                    {row.trackingUrl ? (
                      <>
                        {" · "}
                        <a href={row.trackingUrl}>{t("subs.tracker.carrierTracking")}</a>
                      </>
                    ) : null}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {months.some((row) => row.payment === "UPCOMING" && row.fragrance) ? (
        <p className="m-0 text-[13px] text-[#6E5A50]">{t("subs.tracker.stockNote")}</p>
      ) : null}
    </section>
  );
}

function FragranceMark() {
  return (
    <svg width="62%" height="78%" viewBox="0 0 120 160" aria-hidden="true">
      <rect x="47" y="10" width="26" height="24" rx="4" fill="#C9A46A" />
      <rect x="53" y="34" width="14" height="10" fill="#A9814B" />
      <rect x="24" y="44" width="72" height="104" rx="16" fill="#8E4636" />
      <rect x="32" y="54" width="8" height="80" rx="4" fill="#FFFFFF" opacity="0.22" />
      <rect x="42" y="84" width="36" height="30" rx="3" fill="#F8F4EC" />
    </svg>
  );
}
