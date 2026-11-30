import type {
  SubscriptionDetail,
  SubscriptionUpcomingMonth,
  SubscriptionQueueItem,
  SubscriptionSelectionMode,
} from "../types/subscription.types";
import { DEFAULT_LOCALE, intlLocale } from "@/lib/i18n/locales";
import { englishTranslator, type MessageKey, type Translator } from "@/lib/i18n/messages";
import { queueRows } from "./subscriptionRules";

export type TrackerPaymentStatus =
  | "UPCOMING"
  | "PROCESSING"
  | "PAID"
  | "FAILED"
  | "ACTION_REQUIRED"
  | "RECONCILIATION_REQUIRED"
  | "SKIPPED"
  | "PAUSED";

export type TrackerDeliveryStatus =
  | "NOT_CREATED"
  | "ORDER_PENDING"
  | "MANUAL_REVIEW"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED";

export type SubscriptionCycleSnapshot = {
  cycleNumber: number;
  status: string;
  sku?: string | null;
  /** The free gift the box carried (decided when it was charged). */
  gift?: { sku: string; name: string } | null;
  orderId?: string | null;
  orderNumber?: string | null;
  orderStatus?: string | null;
  fulfillmentStatus?: string | null;
  shipmentStatus?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
};

export type SubscriptionMonthRow = {
  month: number;
  label: string;
  fragrance: string | null;
  /** The free gift's name, on a paid box that carried one; never promised for upcoming months. */
  gift: string | null;
  imageUrl: string | null;
  billingDate: string | null;
  payment: TrackerPaymentStatus;
  orderNumber: string | null;
  orderId: string | null;
  delivery: TrackerDeliveryStatus;
  trackHref: string | null;
  shipmentStatus: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
};

/** Message keys for each month's payment state (`t(TRACKER_PAYMENT_LABEL[status])`). */
export const TRACKER_PAYMENT_LABEL: Record<TrackerPaymentStatus, MessageKey> = {
  UPCOMING: "subs.text.upcoming",
  PROCESSING: "subs.text.processing",
  PAID: "subs.text.paid",
  FAILED: "subs.text.paymentFailed",
  ACTION_REQUIRED: "subs.text.actionRequired",
  RECONCILIATION_REQUIRED: "subs.text.needsReview",
  SKIPPED: "subs.text.skipped",
  PAUSED: "subs.text.pausedMonth",
};

/** Message keys for each month's delivery state. */
export const TRACKER_DELIVERY_LABEL: Record<TrackerDeliveryStatus, MessageKey> = {
  NOT_CREATED: "subs.text.orderNotCreated",
  ORDER_PENDING: "subs.text.orderPending",
  MANUAL_REVIEW: "subs.text.underReview",
  PROCESSING: "subs.text.processing",
  SHIPPED: "subs.text.shipped",
  DELIVERED: "subs.text.delivered",
};

const PAYMENT_FROM_CYCLE: Record<string, TrackerPaymentStatus> = {
  PAID: "PAID",
  FAILED: "FAILED",
  ACTION_REQUIRED: "ACTION_REQUIRED",
  RECONCILIATION_REQUIRED: "RECONCILIATION_REQUIRED",
  PROCESSING: "PROCESSING",
  PENDING: "PROCESSING",
  SKIPPED: "SKIPPED",
};

export function subscriptionOrderTrackHref(input: {
  orderId?: string | null;
}): string | null {
  const orderId = input.orderId?.trim();
  if (!orderId) return null;
  return `/account/orders/${encodeURIComponent(orderId)}#tracking`;
}

export function subscriptionCheckoutOrderPresentation(
  input: {
    orderState?: "CONFIRMED" | "PENDING" | "NONE" | null;
    orderId?: string | null;
    orderNumber?: string | null;
    orderStatus?: string | null;
    fulfillmentStatus?: string | null;
    shipmentStatus?: string | null;
  },
  t: Translator = englishTranslator,
): { orderLabel: string; fulfillmentLabel: string | null; trackHref: string | null } {
  const state = input.orderState ?? "NONE";
  if (state === "PENDING") {
    return { orderLabel: t("subs.success.orderProcessing"), fulfillmentLabel: null, trackHref: null };
  }
  const orderNumber = input.orderNumber?.trim() || "";
  const orderId = input.orderId?.trim() || "";
  if (state !== "CONFIRMED" || !orderNumber) {
    return { orderLabel: t("subs.success.orderNotConfirmed"), fulfillmentLabel: null, trackHref: null };
  }
  const delivery = deliveryFromCycle({
    cycleNumber: 1,
    status: "PAID",
    orderId,
    orderNumber,
    orderStatus: input.orderStatus,
    fulfillmentStatus: input.fulfillmentStatus,
    shipmentStatus: input.shipmentStatus,
  });
  return {
    orderLabel: orderNumber,
    fulfillmentLabel: t(TRACKER_DELIVERY_LABEL[delivery]),
    trackHref: orderId ? subscriptionOrderTrackHref({ orderId }) : null,
  };
}

export function subscriptionCheckoutShowsPaymentForm(view: {
  paymentState: string;
  status: string;
}): boolean {
  return !(view.paymentState === "SUCCESS" && view.status === "ACTIVE");
}

/** The calendar month a shipment falls in ("March"), named in the page's language. */
export function subscriptionMonthName(
  registeredAt: string | null | undefined,
  shipment: number,
  locale: string = DEFAULT_LOCALE,
): string {
  const start = registeredAt ? new Date(registeredAt) : null;
  const base = start && !Number.isNaN(start.getTime()) ? start.getUTCMonth() : 0;
  const index = (base + Math.max(1, shipment) - 1) % 12;
  return new Intl.DateTimeFormat(intlLocale(locale), { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2000, index, 1)),
  );
}

function fragranceName(item: SubscriptionQueueItem | undefined): string | null {
  if (!item) return null;
  return item.name?.trim() || item.sku;
}

function plannedMonth(
  mode: SubscriptionSelectionMode,
  queue: SubscriptionQueueItem[],
  schedule: SubscriptionDetail["surpriseSchedule"],
  month: number,
): { fragrance: string | null; imageUrl: string | null } {
  if (mode === "QUEUE") {
    const item = queue.find((row) => row.position === month);
    return { fragrance: fragranceName(item), imageUrl: item?.imageUrl?.trim() || null };
  }
  const pinned = schedule?.months.find((row) => row.position === month);
  return { fragrance: pinned?.name?.trim() || pinned?.sku || null, imageUrl: pinned?.imageUrl?.trim() || null };
}

function paymentFromCycle(status: string | undefined): TrackerPaymentStatus {
  if (!status) return "UPCOMING";
  return PAYMENT_FROM_CYCLE[status.toUpperCase()] ?? "UPCOMING";
}

function deliveryFromCycle(cycle: SubscriptionCycleSnapshot | undefined): TrackerDeliveryStatus {
  if (cycle?.status?.toUpperCase() === "SKIPPED") return "NOT_CREATED";
  const orderId = cycle?.orderId?.trim() || "";
  const orderNumber = cycle?.orderNumber?.trim() || "";
  if (!orderId && !orderNumber) {
    if (cycle?.status?.toUpperCase() === "SKIPPED") return "NOT_CREATED";
    const payment = paymentFromCycle(cycle?.status);
    return cycle && payment !== "UPCOMING" ? "ORDER_PENDING" : "NOT_CREATED";
  }
  const order = cycle?.orderStatus?.toUpperCase() ?? "";
  const fulfillment = cycle?.fulfillmentStatus?.toUpperCase() ?? "";
  const shipment = cycle?.shipmentStatus?.toUpperCase() ?? "";
  if (order === "MANUAL_REVIEW") return "MANUAL_REVIEW";
  if (order === "DELIVERED" || fulfillment === "FULFILLED" || shipment === "DELIVERED") return "DELIVERED";
  if (
    order === "SHIPMENT_CREATED" ||
    order === "IN_TRANSIT" ||
    shipment === "IN_TRANSIT" ||
    shipment === "SHIPPED" ||
    shipment === "OUT_FOR_DELIVERY" ||
    shipment === "PICKED_UP"
  ) {
    return "SHIPPED";
  }
  return "PROCESSING";
}

export function buildSubscriptionMonths(input: {
  mode: SubscriptionSelectionMode;
  status: string;
  billingEnabled: boolean;
  nextBillingAt: string | null;
  registeredAt?: string | null;
  queue: SubscriptionQueueItem[];
  surpriseSchedule?: SubscriptionDetail["surpriseSchedule"];
  cycles?: SubscriptionCycleSnapshot[];
  /** The page's locale, for month names. */
  locale?: string;
}): SubscriptionMonthRow[] {
  const cycles = new Map((input.cycles ?? []).map((cycle) => [cycle.cycleNumber, cycle]));
  let nextOpenMonth = 0;
  for (let month = 1; month <= 12; month += 1) {
    const payment = cycles.has(month) ? paymentFromCycle(cycles.get(month)?.status) : "UPCOMING";
    if (payment !== "PAID" && payment !== "SKIPPED" && nextOpenMonth === 0) nextOpenMonth = month;
  }

  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    const cycle = cycles.get(month);
    const payment = cycle ? paymentFromCycle(cycle.status) : "UPCOMING";
    const skipped = payment === "SKIPPED";
    const orderId = skipped ? null : cycle?.orderId?.trim() || null;
    const orderNumber = skipped ? null : cycle?.orderNumber?.trim() || null;
    const trackingUrl = cycle?.trackingUrl?.trim() || null;
    const planned = plannedMonth(input.mode, input.queue, input.surpriseSchedule, month);
    return {
      month,
      label: subscriptionMonthName(input.registeredAt, month, input.locale),
      fragrance: planned.fragrance || cycle?.sku?.trim() || null,
      gift: skipped ? null : cycleGiftName(cycle),
      imageUrl: planned.imageUrl,
      billingDate: !skipped && payment !== "PAID" && month === nextOpenMonth ? input.nextBillingAt : null,
      payment,
      orderNumber,
      orderId,
      delivery: deliveryFromCycle(cycle),
      trackHref: skipped || !orderId ? null : subscriptionOrderTrackHref({ orderId }),
      shipmentStatus: skipped ? null : cycle?.shipmentStatus?.trim() || null,
      trackingNumber: skipped ? null : cycle?.trackingNumber?.trim() || null,
      trackingUrl: skipped || !trackingUrl || !/^https?:\/\//i.test(trackingUrl) ? null : trackingUrl,
    };
  });
}

function cycleGiftName(cycle: SubscriptionCycleSnapshot | undefined): string | null {
  return cycle?.gift?.name?.trim() || cycle?.gift?.sku?.trim() || null;
}

/** The calendar month of a date ("February"), in the market's time zone. */
export function monthNameOf(iso: string, locale: string = DEFAULT_LOCALE, timeZone = "UTC"): string {
  return new Intl.DateTimeFormat(intlLocale(locale), { month: "long", timeZone }).format(new Date(iso));
}

function catalogueItem(
  queue: SubscriptionQueueItem[],
  schedule: SubscriptionDetail["surpriseSchedule"],
  ref: { variantId?: string | null; sku?: string | null },
): { name: string | null; imageUrl: string | null } | null {
  const match = (item: { variantId?: string | null; sku?: string | null }) =>
    (ref.variantId && item.variantId === ref.variantId) || (!!ref.sku && item.sku === ref.sku);
  const found = [...(schedule?.months ?? []), ...queue].find(match);
  return found ? { name: found.name?.trim() || null, imageUrl: found.imageUrl?.trim() || null } : null;
}

/**
 * D15: recorded months (paid, in progress, skipped) followed by the boxes the backend says are
 * still to come, each labelled by its own date. Nothing is predicted here: the fragrance of a
 * coming box is the one the renewal engine will choose, so a skipped or paused month never shows
 * a fragrance that will in fact go in the next box.
 */
export function buildMonthsFromUpcoming(input: {
  queue: SubscriptionQueueItem[];
  surpriseSchedule?: SubscriptionDetail["surpriseSchedule"];
  cycles: Array<SubscriptionCycleSnapshot & { periodStart?: string | null; variantId?: string | null }>;
  upcoming: SubscriptionUpcomingMonth[];
  registeredAt?: string | null;
  locale?: string;
  timeZone?: string;
}): SubscriptionMonthRow[] {
  const locale = input.locale ?? DEFAULT_LOCALE;
  const tz = input.timeZone ?? "UTC";
  const ahead = new Set(input.upcoming.flatMap((row) => (row.cycleNumber == null ? [] : [row.cycleNumber])));
  // A skip recorded for a billing day the backend now lists (e.g. one a pause covers) is shown
  // once, from the upcoming list.
  const DAY_MS = 24 * 60 * 60 * 1000;
  const listedDays = input.upcoming.map((row) => new Date(row.date).getTime());
  const listed = (cycle: { status: string; periodStart?: string | null }) =>
    cycle.status.toUpperCase() === "SKIPPED" &&
    !!cycle.periodStart &&
    listedDays.some((day) => Math.abs(day - new Date(cycle.periodStart as string).getTime()) < DAY_MS);
  const recorded = [...input.cycles]
    .filter((cycle) => !ahead.has(cycle.cycleNumber) && !listed(cycle))
    .sort((a, b) => a.cycleNumber - b.cycleNumber)
    .map((cycle) => {
      const payment = paymentFromCycle(cycle.status);
      const skipped = payment === "SKIPPED";
      const item = catalogueItem(input.queue, input.surpriseSchedule, cycle);
      const orderId = skipped ? null : cycle.orderId?.trim() || null;
      const trackingUrl = cycle.trackingUrl?.trim() || null;
      return {
        label: cycle.periodStart
          ? monthNameOf(cycle.periodStart, locale, tz)
          : subscriptionMonthName(input.registeredAt, cycle.cycleNumber, locale),
        fragrance: skipped ? null : item?.name || cycle.sku?.trim() || null,
        gift: skipped ? null : cycleGiftName(cycle),
        imageUrl: skipped ? null : item?.imageUrl ?? null,
        billingDate: null,
        payment,
        orderNumber: skipped ? null : cycle.orderNumber?.trim() || null,
        orderId,
        delivery: deliveryFromCycle(cycle),
        trackHref: skipped || !orderId ? null : subscriptionOrderTrackHref({ orderId }),
        shipmentStatus: skipped ? null : cycle.shipmentStatus?.trim() || null,
        trackingNumber: skipped ? null : cycle.trackingNumber?.trim() || null,
        trackingUrl: skipped || !trackingUrl || !/^https?:\/\//i.test(trackingUrl) ? null : trackingUrl,
      };
    });
  const coming = input.upcoming.map((row) => {
    const item = row.fragrance ? catalogueItem(input.queue, input.surpriseSchedule, row.fragrance) : null;
    return {
      label: monthNameOf(row.date, locale, tz),
      fragrance: row.fragrance ? item?.name || row.fragrance.name || row.fragrance.sku : null,
      // The gift is chosen when the box is charged: nothing is promised for a coming month.
      gift: null,
      imageUrl: item?.imageUrl ?? null,
      billingDate: row.status === "UPCOMING" ? row.date : null,
      payment: (row.status === "UPCOMING" ? "UPCOMING" : row.status) as TrackerPaymentStatus,
      orderNumber: null,
      orderId: null,
      delivery: "NOT_CREATED" as TrackerDeliveryStatus,
      trackHref: null,
      shipmentStatus: null,
      trackingNumber: null,
      trackingUrl: null,
    };
  });
  return [...recorded, ...coming].map((row, index) => ({ month: index + 1, ...row }));
}

export function monthsFromAgreement(
  detail: Pick<
    SubscriptionDetail,
    "selectionMode" | "status" | "billingEnabled" | "nextBillingAt" | "nextChargeAt" | "registeredAt" | "queue" | "surpriseSchedule" | "billingCycles" | "upcomingMonths"
  >,
  locale: string = DEFAULT_LOCALE,
  timeZone?: string,
): SubscriptionMonthRow[] {
  if (detail.upcomingMonths) {
    return buildMonthsFromUpcoming({
      queue: queueRows(detail.queue),
      surpriseSchedule: detail.surpriseSchedule,
      cycles: detail.billingCycles ?? [],
      upcoming: detail.upcomingMonths,
      registeredAt: detail.registeredAt,
      locale,
      timeZone,
    });
  }
  return buildSubscriptionMonths({
    mode: detail.selectionMode,
    status: detail.status,
    billingEnabled: detail.billingEnabled,
    // The next charge (after the pause, while paused), not the stored billing day.
    nextBillingAt: detail.nextChargeAt !== undefined ? detail.nextChargeAt : detail.nextBillingAt,
    registeredAt: detail.registeredAt,
    queue: queueRows(detail.queue),
    surpriseSchedule: detail.surpriseSchedule,
    cycles: detail.billingCycles,
    locale,
  });
}
