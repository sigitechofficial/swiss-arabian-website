"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import type { Translator } from "@/lib/i18n/messages";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { formatOrderDate } from "@/features/orders/utils/orderStatus";
import type { SubscriptionDetail } from "../types/subscription.types";
import { accountStatusPillClass } from "@/features/account/components/AccountStatus";
import {
  boxRefunded,
  boxStage,
  boxStatus,
  monthsFromAgreement,
  TRACKER_PAYMENT_LABEL,
  TRACKER_PRE_ORDER_LABEL,
  withBoxLabels,
  type SubscriptionCycleSnapshot,
  type SubscriptionMonthRow,
} from "../utils/subscriptionMonthlyTracker";
import { MediaImage } from "@/components/ui/MediaImage";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { tileGround, photoCorner } from "@/styles/productCard";

/** A month that is not going ahead (skipped or paused). */
const MUTED_CHIP = "bg-[#F3EEE6] text-[#6E5A50]";

function monthStatusChip(row: SubscriptionMonthRow, t: Translator): { label: string; className: string } {
  if (row.payment === "SKIPPED") return { label: t("subs.text.skipped"), className: MUTED_CHIP };
  // Finding 8: a box after an open-ended pause waits for the resume, like a paused month.
  if (row.payment === "PAUSED" || row.afterResume) return { label: t("subs.text.pausedMonth"), className: MUTED_CHIP };
  // An ordered box: its order's status and tone, the words and colour of its order page (J-UX3, S1).
  const status = boxStatus(row, t);
  if (status) return { label: status.label, className: accountStatusPillClass(status.tone) };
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
  if (row.delivery === "ORDER_PENDING") return t(TRACKER_PRE_ORDER_LABEL.ORDER_PENDING);
  if (row.payment === "PAID") return t("subs.tracker.noReference");
  return null;
}

export function SubscriptionMonthlyTracker({
  detail,
  cycles,
}: {
  detail: Pick<
    SubscriptionDetail,
    "selectionMode" | "status" | "billingEnabled" | "nextBillingAt" | "nextChargeAt" | "registeredAt" | "queue" | "surpriseSchedule" | "billingCycles" | "upcomingMonths" | "planYear"
  >;
  cycles?: SubscriptionCycleSnapshot[];
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const months = withBoxLabels(
    monthsFromAgreement(
      {
        ...detail,
        billingCycles: cycles ?? detail.billingCycles,
      },
      locale,
      timeZone,
    ),
    t,
  );
  // U137: one line for where the year stands (each month's chip says the rest); paid months are
  // counted in the plan-progress tile, so they aren't repeated here.
  // The counts read each box's stage, the same one its chip shows (J-UX3): "on their way" is only
  // what the courier has; a box still being prepared is counted as that.
  const stages = months.map((row) => boxStage(row));
  const delivered = stages.filter((stage) => stage === "DELIVERED").length;
  // A fully refunded box is counted as that (it is not a paid month in the tile).
  const refunded = months.filter((row) => boxRefunded(row)).length;
  const onTheWay = stages.filter((stage) => stage === "WITH_COURIER").length;
  const preparing = stages.filter((stage) => stage === "PREPARING").length;
  const skipped = months.filter((row) => row.payment === "SKIPPED").length;
  const toCome = detail.status === "CANCELLED" ? 0 : months.filter((row) => row.payment === "UPCOMING").length;
  const summary = [
    delivered ? t("subs.tracker.countDelivered", { count: delivered }) : null,
    refunded ? t("subs.tracker.countRefunded", { count: refunded }) : null,
    preparing ? t("subs.tracker.countPreparing", { count: preparing }) : null,
    onTheWay ? t("subs.tracker.countOnTheWay", { count: onTheWay }) : null,
    skipped ? t("subs.tracker.countSkipped", { count: skipped }) : null,
    toCome ? t("subs.tracker.countToCome", { count: toCome }) : null,
  ].filter((part): part is string => Boolean(part));

  return (
    <section className="flex flex-col gap-5 rounded-[20px] border border-[#E6DCCB] bg-white p-6" aria-labelledby="subscription-months">
      <div className="flex flex-col gap-1">
        <h2 id="subscription-months" className="m-0 text-title-lg font-bold text-[#2B1D17]">{(detail.planYear?.number ?? 1) > 1 ? t("subs.tracker.titleYear", { year: detail.planYear!.number }) : t("subs.tracker.title")}</h2>
        {summary.length ? (
          <span className="text-sm font-medium text-[#5A463C]">{summary.join(t("subs.tracker.partSeparator"))}</span>
        ) : null}
      </div>
      <ol className="m-0 grid list-none grid-cols-2 gap-3.5 p-0 sm:grid-cols-4">
        {months.map((row) => {
          const chosen = Boolean(row.fragrance);
          // Paused billing days and skipped months: nothing is charged or sent.
          const idle = row.payment === "PAUSED" || row.payment === "SKIPPED";
          const upNext = !chosen && Boolean(row.billingDate);
          const chip = monthStatusChip(row, t);
          // The frame follows the box's stage: green once delivered, amber while still coming; a box
          // off the delivery path (cancelled, refunded) is framed like any other month, not "in progress".
          const stage = boxStage(row);
          const border = stage === "DELIVERED"
            ? "border-2 border-[#2E7D45]"
            : stage && stage !== "OFF_PATH"
              ? "border-2 border-[#C9842A]"
              : upNext
                ? "border border-[#D9B8AA]"
                : chosen
                  ? "border border-[#E6DCCB]"
                  : "border border-[#EDE4D6]";
          return (
            <li
              key={row.month}
              className={`flex min-w-0 flex-col gap-2.5 ${photoCorner} bg-white p-2.5 ${border}`}
            >
              <div className={`flex aspect-square items-center justify-center overflow-hidden ${photoCorner} ${chosen ? `${tileGround} bg-white` : "border-2 border-dashed border-[#D9CBB6] bg-[#FBF8F2] text-label font-semibold text-[#6E5A50]"}`}>
                {chosen ? (
                  row.imageUrl ? <MediaImage src={row.imageUrl} alt="" width={200} height={200} className="h-full w-full object-contain p-2" /> : <FragranceMark />
                ) : idle ? (
                  // The chip below names it (Skipped / Paused): the box shows a quiet mark, not the word twice.
                  <svg viewBox="0 0 24 24" className="size-8 text-[#B9A890]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="8.5" />
                    <path d="M6 18 18 6" />
                  </svg>
                ) : (
                  t("subs.tracker.notChosen")
                )}
              </div>
              <div className="flex flex-col gap-1 px-0.5">
                <strong className="text-body font-bold text-[#2B1D17]">{row.label}</strong>
                <span className={`w-fit rounded-full px-2.5 py-0.5 text-caption font-semibold ${chip.className}`}>{chip.label}</span>
                <span className="text-xs text-[#6E5A50]">{row.billingDate ? formatOrderDate(row.billingDate, { timeZone, locale }) : row.afterResume ? t("subs.tracker.dateOnResume") : ""}</span>
                <span className={`flex min-w-0 items-baseline gap-1 text-label ${chosen ? "font-semibold text-[#2B1D17]" : "text-[#6E5A50]"}`}>
                  <span dir="auto" className={idle ? "min-w-0" : "min-w-0 truncate"} title={row.fragrance ?? undefined}>
                    {row.fragrance ?? (idle ? t("subs.tracker.nothingSent") : t("subs.tracker.notPlanned"))}
                  </span>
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
        <p className="m-0 text-label text-[#6E5A50]">{t("subs.tracker.stockNote")}</p>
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
