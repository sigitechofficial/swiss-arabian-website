"use client";

import { subscriptionBoxLine, subscriptionHref } from "../utils/subscriptionBox";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { PageLoading } from "@/components/ui/PageLoading";
import { AccountPageShell } from "@/features/account/components/AccountPageShell";
import { AccountPageTitle } from "@/features/account/components/AccountPageTitle";
import { AccountStatusPill, accountStatusPillClass } from "@/features/account/components/AccountStatus";
import { SizedImage } from "@/components/ui/SizedImage";
import { tileGround, photoCorner } from "@/styles/productCard";
import { accountContainer } from "@/features/account/constants/accountLayout";
import type { OrderSummaryApi } from "@/features/account/api/customerOrders.service";
import { formatMoney } from "@/lib/format/money";
import {
  formatOrderDate,
  customerOrderStatus,
  customerOrderNote,
  customerOrderStatusDisplay,
  type CustomerOrderStatusKind,
  shipmentStatusLabel,
} from "../utils/orderStatus";
import { useCustomerOrders } from "../hooks/useCustomerOrders";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { orderDisplayNumber } from "@/features/orders/utils/orderDisplayNumber";
import { tapArea } from "@/styles/tapArea";

const ACTION_CLASS =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border px-4 text-caption font-semibold transition-colors max-[599px]:flex-1";

/** How many product pictures a row shows before "+N more" (the server sends up to 4). */
const SHOWN_PICTURES = 3;

const ICON = {
  className: "size-[18px]",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** One picture per kind of status, so the list reads at a glance (owner 2026-12-22: not only text). */
function StatusIcon({ kind }: { kind: CustomerOrderStatusKind }) {
  switch (kind) {
    case "Delivered":
      return (
        <svg {...ICON}>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      );
    case "Shipped":
      return (
        <svg {...ICON}>
          <path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7" />
          <circle cx="6.5" cy="17.5" r="1.8" />
          <circle cx="17" cy="17.5" r="1.8" />
        </svg>
      );
    case "PAYMENT_PENDING":
      return (
        <svg {...ICON}>
          <rect x="3" y="5.5" width="18" height="13" rx="2" />
          <path d="M3 9.5h18M7 14.5h3" />
        </svg>
      );
    case "CANCELLED":
    case "FAILED":
      return (
        <svg {...ICON}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="m9 9 6 6M15 9l-6 6" />
        </svg>
      );
    case "REFUND_PENDING":
    case "REFUNDED":
      return (
        <svg {...ICON}>
          <path d="M8 7.5 4.5 11 8 14.5" />
          <path d="M4.5 11H15a4.5 4.5 0 0 1 0 9h-3" />
        </svg>
      );
    case "REVIEW":
    case "OTHER":
      return (
        <svg {...ICON}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5v5.5M12 16.3v.2" />
        </svg>
      );
    default:
      // Placed, confirmed, being prepared: the parcel.
      return (
        <svg {...ICON}>
          <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" />
          <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
        </svg>
      );
  }
}

function MetaIcon({ name }: { name: "order" | "date" | "bag" }) {
  return (
    <svg {...ICON} className="size-4 shrink-0 text-sa-muted">
      {name === "order" ? (
        <path d="M7 3.5h10v17l-2.5-1.5-2.5 1.5-2.5-1.5L7 20.5zM10 8h4M10 11.5h4" />
      ) : name === "date" ? (
        <>
          <rect x="3.5" y="5" width="17" height="15" rx="2" />
          <path d="M3.5 9.5h17M8 3v4M16 3v4" />
        </>
      ) : (
        <>
          <path d="M5 8h14l-1 12H6z" />
          <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
        </>
      )}
    </svg>
  );
}

/** The order's first products, as pictures on the shop's product ground; "+N" for the rest. */
function OrderPictures({ order }: { order: OrderSummaryApi }) {
  const t = useShopCopy();
  const items = order.previewItems ?? [];
  if (items.length === 0) return null;
  const shown = items.slice(0, SHOWN_PICTURES);
  const shownUnits = shown.reduce((sum, item) => sum + item.quantity, 0);
  const more = Math.max(0, order.itemCount - shownUnits);
  return (
    <ul className="m-0 flex list-none items-center gap-2 p-0">
      {shown.map((item, index) => (
        <li
          key={`${item.productId ?? "line"}-${index}`}
          className={`${tileGround} relative size-16 shrink-0 overflow-hidden ${photoCorner} border border-sa-border max-[599px]:size-14`}
          title={item.name}
        >
          {item.imageUrl ? (
            <SizedImage width={64} src={item.imageUrl} alt={item.name} className="size-full object-contain p-1" />
          ) : (
            <span className="flex size-full items-center justify-center text-sa-muted">
              <MetaIcon name="bag" />
              <span className="sr-only">{item.name}</span>
            </span>
          )}
          {item.quantity > 1 ? (
            <span className="absolute end-1 top-1 rounded-full bg-sa-primary px-1.5 text-caption font-bold leading-4 text-white">
              ×{item.quantity}
            </span>
          ) : null}
        </li>
      ))}
      {more > 0 ? (
        <li className={`flex size-16 shrink-0 items-center justify-center ${photoCorner} border border-dashed border-sa-border text-caption font-semibold text-sa-secondary max-[599px]:size-14`}>
          {t("orders.moreProducts", { count: more })}
        </li>
      ) : null}
    </ul>
  );
}

function OrderRow({ order }: { order: OrderSummaryApi }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const { label, tone, headline } = customerOrderStatusDisplay(order.customerState, t);
  const note = customerOrderNote(order.customerState, t);
  const { kind } = customerOrderStatus(order.customerState);
  // The server's one button for the order: pay, track or view (UAE-G460).
  const action = order.customerState.primaryAction;
  const detailHref = `/account/orders/${order.orderId}`;
  const shipmentNote = order.shipment ? shipmentStatusLabel(order.shipment.status, t) : null;
  // Links say which order they open (UAE-G903: two unnamed links per order, on every order).
  const number = orderDisplayNumber(order);
  const named = (key: "orders.viewDetailsNamed" | "orders.completePaymentNamed" | "orders.trackOrderNamed") =>
    number ? t(key, { number }) : undefined;

  return (
    <article className="overflow-hidden rounded-2xl border border-sa-border bg-white shadow-[0_1px_2px_rgba(43,29,23,0.04)] transition-shadow hover:shadow-[0_10px_28px_-14px_rgba(43,29,23,0.28)]">
      {/* Status first: an icon in the status colour, the sentence, then the pill. */}
      <div className="flex items-start gap-3 px-5 pt-5 sm:px-6">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-full ${accountStatusPillClass(tone)}`}
        >
          <StatusIcon kind={kind} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="m-0 text-body-sm font-semibold text-sa-primary">{headline}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-sa-muted">
            {number ? (
              <span className="inline-flex items-center gap-1.5">
                <MetaIcon name="order" />
                <span className="sr-only">{t("account.orderLabel")}</span>
                <bdi className="font-mono font-semibold text-sa-primary">{number}</bdi>
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <MetaIcon name="date" />
              <span className="sr-only">{t("orders.date")}</span>
              {formatOrderDate(order.createdAt, { locale, timeZone })}
            </span>
          </div>
          {/* Phones: the pill under the date, in the same place on every card. */}
          <span className="mt-2 inline-flex flex-wrap gap-1.5 min-[600px]:hidden">
            <AccountStatusPill label={label} tone={tone} />
            {note ? <AccountStatusPill {...note} /> : null}
          </span>
        </div>
        <span className="flex shrink-0 flex-col items-end gap-1.5 max-[599px]:hidden">
          <AccountStatusPill label={label} tone={tone} />
          {note ? <AccountStatusPill {...note} /> : null}
        </span>
      </div>

      {order.subscription ? (
        // D51: a subscription box says so, with its plan and month.
        <div className="mt-3 flex flex-wrap items-center gap-2 px-5 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--copper)] px-2.5 py-1 text-caption font-semibold leading-none text-white">
            <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M2.5 8a5.5 5.5 0 0 1 9.4-3.9M13.5 8a5.5 5.5 0 0 1-9.4 3.9M12 1.8v2.6H9.4M4 14.2v-2.6h2.6" />
            </svg>
            {t("orders.subBox.chip")}
          </span>
          <LocaleLink
            href={subscriptionHref(order.subscription)}
            className={`${tapArea} text-body-sm font-semibold text-sa-primary underline-offset-2 hover:text-terra hover:underline`}
          >
            {subscriptionBoxLine(order.subscription, t, locale)}
          </LocaleLink>
        </div>
      ) : null}

      {/* What was bought: pictures, count and total. */}
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 px-5 sm:px-6">
        <OrderPictures order={order} />
        <div className="min-w-0">
          <p className="m-0 inline-flex items-center gap-1.5 text-caption text-sa-muted">
            <MetaIcon name="bag" />
            {t("account.itemCount", { count: order.itemCount })}
          </p>
          <p className="m-0 mt-0.5 text-body-lg font-bold text-sa-primary">
            {formatMoney(Number(order.total), order.currency)}
          </p>
        </div>
      </div>

      {shipmentNote || order.shipment?.trackingNumber ? (
        <p className="m-0 mt-3 px-5 text-caption text-sa-muted sm:px-6">
          {shipmentNote}
          {shipmentNote && order.shipment?.trackingNumber ? <> &nbsp;·&nbsp; </> : null}
          {order.shipment?.trackingNumber ? (
            <>
              {t("orders.trackingLabel")} <bdi className="font-mono text-sa-primary">{order.shipment.trackingNumber}</bdi>
            </>
          ) : null}
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-sa-border bg-section-soft/60 px-5 py-3 sm:px-6">
        {action === "PAY" ? (
          <LocaleLink
            href={`/checkout/payment/cancel?orderId=${encodeURIComponent(order.orderId)}`}
            className={`${ACTION_CLASS} border-terra bg-terra text-white hover:bg-[var(--copper-soft)]`}
            aria-label={named("orders.completePaymentNamed")}
          >
            {t("orders.completePaymentArrow")}
          </LocaleLink>
        ) : action === "TRACK" ? (
          <LocaleLink
            href={`${detailHref}#tracking`}
            className={`${ACTION_CLASS} border-terra bg-terra text-white hover:bg-[var(--copper-soft)]`}
            aria-label={named("orders.trackOrderNamed")}
          >
            {t("orders.trackOrderArrow")}
          </LocaleLink>
        ) : null}
        <LocaleLink
          href={detailHref}
          className={`${ACTION_CLASS} border-sa-border bg-white text-sa-primary hover:border-terra hover:text-terra`}
          aria-label={named("orders.viewDetailsNamed")}
        >
          {t("orders.viewDetails")}
        </LocaleLink>
      </div>
    </article>
  );
}

function EmptyOrders() {
  const t = useShopCopy();
  return (
    <div className={`${accountContainer} py-16 text-center`}>
      <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-section-soft">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className="text-sa-muted" aria-hidden="true">
          <rect x="4" y="8" width="20" height="16" rx="2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M9 8V6a5 5 0 0110 0v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </div>
      <p className="text-body-sm font-semibold text-sa-primary">{t("account.noOrders")}</p>
      <p className="mt-1 text-caption text-sa-muted">{t("orders.emptyText")}</p>
      <LocaleLink
        href="/products"
        className="mt-5 inline-flex h-10 items-center justify-center rounded bg-terra px-6 text-caption font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[var(--copper-soft)]"
      >
        {t("orders.startShopping")}
      </LocaleLink>
    </div>
  );
}

export function PurchaseHistoryPageView() {
  const { isLoading, isError, refetch, orders, active, past, totalPages, currentPage, previous, next } =
    useCustomerOrders();
  const t = useShopCopy();

  return (
    <AccountPageShell>
      <AccountPageTitle title={t("account.tab.orders")} />

      {isLoading ? (
        <PageLoading shape="list" label={t("orders.loading")} />
      ) : isError ? (
        <div className={`${accountContainer} py-16 text-center`}>
          <p className="text-label text-sa-primary">{t("orders.loadFailed")}</p>
          <button
            type="button"
            onClick={refetch}
            className="mt-3 text-caption font-semibold text-terra underline underline-offset-4"
          >
            {t("tryAgain")}
          </button>
        </div>
      ) : orders.length === 0 ? (
        <EmptyOrders />
      ) : (
        <>
          {active.length > 0 ? (
            <section className={`${accountContainer} pt-8 pb-2`}>
              <h2 className="text-title-sm font-bold text-sa-primary lg:text-title">{t("orders.active")}</h2>
              <div className="mt-5 flex flex-col gap-5">
                {active.map((o) => (
                  <OrderRow key={o.orderId} order={o} />
                ))}
              </div>
            </section>
          ) : null}

          {past.length > 0 ? (
            <section className={`${accountContainer} pt-8 pb-2`}>
              <h2 className="text-title-sm font-bold text-sa-primary lg:text-title">{t("orders.past")}</h2>
              <div className="mt-5 flex flex-col gap-5">
                {past.map((o) => (
                  <OrderRow key={o.orderId} order={o} />
                ))}
              </div>
            </section>
          ) : null}

          {totalPages > 1 ? (
            <div className={`${accountContainer} flex items-center justify-center gap-3 py-8`}>
              <button
                type="button"
                onClick={previous}
                disabled={currentPage === 1}
                className="flex h-9 items-center gap-1.5 rounded border border-sa-border px-4 text-caption font-medium text-sa-primary transition-colors hover:border-terra disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t("orders.previous")}
              </button>
              <span className="text-caption text-sa-muted">
                {t("orders.pageOf", { page: currentPage, total: totalPages })}
              </span>
              <button
                type="button"
                onClick={next}
                disabled={currentPage === totalPages}
                className="flex h-9 items-center gap-1.5 rounded border border-sa-border px-4 text-caption font-medium text-sa-primary transition-colors hover:border-terra disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t("orders.next")}
              </button>
            </div>
          ) : null}

          <p className={`${accountContainer} pt-6 text-caption text-sa-muted`}>
            {t("orders.guestPrompt")}{" "}
            <LocaleLink className={`${tapArea} text-terra underline underline-offset-2`} href="/track">
              {t("orders.guestLink")}
            </LocaleLink>
            {t("orders.guestEnd")}
          </p>
        </>
      )}

      <div className="h-10" />
    </AccountPageShell>
  );
}
