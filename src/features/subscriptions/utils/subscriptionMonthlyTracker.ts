import type {
  SubscriptionDetail,
  SubscriptionUpcomingMonth,
  SubscriptionQueueItem,
  SubscriptionSelectionMode,
} from "../types/subscription.types";
import { DEFAULT_LOCALE, intlLocale } from "@/lib/i18n/locales";
import { englishTranslator, type MessageKey, type Translator } from "@/lib/i18n/messages";
import { queueRows } from "./subscriptionRules";
import {
  customerOrderStatus,
  customerOrderStatusDisplay,
  ORDER_PROGRESS_STEP_KEYS,
  type CustomerOrderState,
  type CustomerOrderStatusKind,
  type StatusDisplay,
} from "@/features/orders/utils/orderStatus";

export type TrackerPaymentStatus =
  | "UPCOMING"
  | "PROCESSING"
  | "PAID"
  | "FAILED"
  | "ACTION_REQUIRED"
  | "RECONCILIATION_REQUIRED"
  | "SKIPPED"
  | "PAUSED";

/**
 * Where a month's box is in the ordering flow, before its order speaks for itself: no order (a
 * month to come, skipped, or unpaid), paid with its order still being created, or ordered. Once
 * ordered, the box's status is its order's (`orderState`, the shared rule): never a second
 * vocabulary here (J-UX3 root, subscription-jux-2026-12-19 S1).
 */
export type TrackerDeliveryStatus = "NOT_CREATED" | "ORDER_PENDING" | "ORDERED";

export type SubscriptionCycleSnapshot = {
  cycleNumber: number;
  status: string;
  sku?: string | null;
  /** The name of what the box held (the catalogue's), from the backend (U127). */
  name?: string | null;
  /** The photo of what the box held, from the backend. */
  imageUrl?: string | null;
  /** The free gift the box carried (decided when it was charged). */
  gift?: { sku: string; name: string } | null;
  orderId?: string | null;
  orderNumber?: string | null;
  /** Finding 7: a paid box whose order was cancelled (it sent nothing; the server's rule). */
  boxCancelled?: boolean | null;
  /** Where the box's order is for its customer (server's shared rule, verification V23). */
  customerState?: CustomerOrderState | null;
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
  /** Finding 7: its order was cancelled, so it sent nothing and takes no Pick my own list place. */
  boxCancelled?: boolean;
  /**
   * Finding 8: a box still to come while a pause has no end (staff pause, payment retries used
   * up). It has no date until the plan is resumed, so it is named by its box number.
   */
  afterResume?: boolean;
  /** The box's number in the plan (set on an after-resume box, which has no month name). */
  boxNumber?: number | null;
  delivery: TrackerDeliveryStatus;
  /** The server's state of the box's order (null with no order): the box's status, as on its order page. */
  orderState: CustomerOrderState | null;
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

/**
 * A box whose order was fully refunded (returned, or cancelled once its refund is complete). The
 * money is back, so its month is not a paid one, though its billing cycle still says paid: the
 * plan-progress count, the year's counts and the locked month's label all read this. A partly
 * refunded box keeps its order's step and still counts.
 */
export function boxRefunded(row: BoxRow): boolean {
  return row.delivery === "ORDERED" && !!row.orderState && customerOrderStatus(row.orderState).kind === "REFUNDED";
}

/**
 * Where an ordered box is, read only from its order's state through the shared order status
 * (`customerOrderStatus`): the month chip, the current-box card and the year's counts all use
 * this, and so does the box's order page, so none of them disagree (J-UX3, S1).
 * `PREPARING`: ordered, not yet with the courier. `WITH_COURIER`: handed over, not delivered.
 * `ON_HOLD`: under review (still coming, not "being prepared"). `OFF_PATH`: cancelled, refunded,
 * failed or not delivered. `null`: no order yet (a month to come, skipped, paused, unpaid).
 */
export type BoxStage = "PREPARING" | "WITH_COURIER" | "DELIVERED" | "ON_HOLD" | "OFF_PATH";

const STAGE_OF_KIND: Record<CustomerOrderStatusKind, BoxStage> = {
  PAYMENT_PENDING: "PREPARING",
  Placed: "PREPARING",
  Confirmed: "PREPARING",
  Preparing: "PREPARING",
  Shipped: "WITH_COURIER",
  Delivered: "DELIVERED",
  REVIEW: "ON_HOLD",
  CANCELLED: "OFF_PATH",
  REFUND_PENDING: "OFF_PATH",
  REFUNDED: "OFF_PATH",
  FAILED: "OFF_PATH",
  OTHER: "OFF_PATH",
};

type BoxRow = Pick<SubscriptionMonthRow, "delivery" | "orderState">;

export function boxStage(row: BoxRow): BoxStage | null {
  if (row.delivery !== "ORDERED") return null;
  // Ordered, and the answer carried no state for it: nothing is known past "placed".
  if (!row.orderState) return "PREPARING";
  return STAGE_OF_KIND[customerOrderStatus(row.orderState).kind];
}

/**
 * An ordered box's status words and tone: its order's own (`customerOrderStatusDisplay`), so the
 * month chip, the card and the order page say the same thing in every language. Null with no order.
 */
export function boxStatus(row: BoxRow, t: Translator = englishTranslator): StatusDisplay | null {
  if (row.delivery !== "ORDERED") return null;
  if (!row.orderState) return { label: t(ORDER_PROGRESS_STEP_KEYS[0]!), tone: "muted" };
  const { label, tone } = customerOrderStatusDisplay(row.orderState, t);
  return { label, tone };
}

/** The box still coming (being prepared, held for review, or with the courier): the current-box card. */
export function boxStillComing(row: BoxRow): boolean {
  const stage = boxStage(row);
  return stage === "PREPARING" || stage === "WITH_COURIER" || stage === "ON_HOLD";
}

/**
 * The current-box card's four steps: the month's payment, then the order tracker's own last three
 * steps in its own words (`ORDER_PROGRESS_STEP_KEYS`), each lit from the order's tracker step. The
 * card keeps four columns (J-UX5); "Placed" and "Confirmed" say nothing for a box that renews itself.
 */
export function boxSteps(row: Pick<SubscriptionMonthRow, "payment" | "delivery" | "orderState">): Array<{ key: MessageKey; on: boolean }> {
  const step = row.orderState?.progressStep ?? (row.delivery === "ORDERED" && !row.orderState ? 0 : -1);
  const paid = row.payment === "PAID" || row.delivery !== "NOT_CREATED";
  return [
    { key: "subs.step.paid", on: paid },
    { key: ORDER_PROGRESS_STEP_KEYS[2]!, on: step >= 2 },
    { key: ORDER_PROGRESS_STEP_KEYS[3]!, on: step >= 3 },
    { key: ORDER_PROGRESS_STEP_KEYS[4]!, on: step >= 4 },
  ];
}

/** Message keys for a month's place before its order exists. */
export const TRACKER_PRE_ORDER_LABEL: Record<Exclude<TrackerDeliveryStatus, "ORDERED">, MessageKey> = {
  NOT_CREATED: "subs.text.orderNotCreated",
  ORDER_PENDING: "subs.text.orderPending",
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
    customerState?: CustomerOrderState | null;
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
  const status = boxStatus({ delivery: "ORDERED", orderState: input.customerState ?? null }, t);
  return {
    orderLabel: orderNumber,
    fulfillmentLabel: status?.label ?? null,
    trackHref: orderId ? subscriptionOrderTrackHref({ orderId }) : null,
  };
}

export function subscriptionCheckoutShowsPaymentForm(view: {
  paymentState: string;
  status: string;
}): boolean {
  return !(view.paymentState === "SUCCESS" && view.status === "ACTIVE");
}

/**
 * The calendar month a shipment falls in ("March"), named in the page's language. The month is the
 * one in the market's time zone (F69: a box paid at 1 am on 1 April in Dubai is April, not the
 * 31 March of UTC).
 */
export function subscriptionMonthName(
  registeredAt: string | null | undefined,
  shipment: number,
  locale: string = DEFAULT_LOCALE,
  timeZone = "UTC",
): string {
  const start = registeredAt ? new Date(registeredAt) : null;
  const base =
    start && !Number.isNaN(start.getTime())
      ? Number(new Intl.DateTimeFormat("en-US", { month: "numeric", timeZone }).format(start)) - 1
      : 0;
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
  schedule: SubscriptionDetail["surpriseSchedule"] | undefined,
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
  if (orderId || orderNumber) return "ORDERED";
  // An order is on its way only once the month is paid; an unpaid month (bank check, failed
  // payment) has none coming yet.
  return cycle && paymentFromCycle(cycle.status) === "PAID" ? "ORDER_PENDING" : "NOT_CREATED";
}

/** The box's order state as the server sent it; none for a skipped month or one with no order. */
function orderStateOf(cycle: SubscriptionCycleSnapshot | undefined, skipped: boolean): CustomerOrderState | null {
  if (skipped || deliveryFromCycle(cycle) !== "ORDERED") return null;
  return cycle?.customerState ?? null;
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
  /** The market's time zone: month names on its calendar (F69). */
  timeZone?: string;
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
      label: subscriptionMonthName(input.registeredAt, month, input.locale, input.timeZone),
      // U127: a charged month names what it held; a month still to come, what is planned.
      fragrance: cycle?.name?.trim() || planned.fragrance || cycle?.sku?.trim() || null,
      gift: skipped ? null : cycleGiftName(cycle),
      imageUrl: planned.imageUrl,
      billingDate: !skipped && payment !== "PAID" && month === nextOpenMonth ? input.nextBillingAt : null,
      payment,
      orderNumber,
      orderId,
      boxCancelled: cycle?.boxCancelled === true,
      delivery: deliveryFromCycle(cycle),
      orderState: orderStateOf(cycle, skipped),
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
  schedule: SubscriptionDetail["surpriseSchedule"] | undefined,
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
  /** The market's time zone: months are named on its calendar (required, never UTC by default). */
  timeZone: string;
  /** F74: only this agreement year's months are shown (year 2 = months 13–24). */
  planYear?: { firstCycle: number; lastCycle: number } | null;
}): SubscriptionMonthRow[] {
  const locale = input.locale ?? DEFAULT_LOCALE;
  const tz = input.timeZone;
  const inYear = (cycleNumber: number) =>
    !input.planYear || (cycleNumber >= input.planYear.firstCycle && cycleNumber <= input.planYear.lastCycle);
  const ahead = new Set(input.upcoming.flatMap((row) => (row.cycleNumber == null ? [] : [row.cycleNumber])));
  // A skip recorded for a billing day the backend now lists (e.g. one a pause covers) is shown
  // once, from the upcoming list.
  const DAY_MS = 24 * 60 * 60 * 1000;
  const listedDays = input.upcoming.flatMap((row) => (row.date ? [new Date(row.date).getTime()] : []));
  const listed = (cycle: { status: string; periodStart?: string | null }) =>
    cycle.status.toUpperCase() === "SKIPPED" &&
    !!cycle.periodStart &&
    listedDays.some((day) => Math.abs(day - new Date(cycle.periodStart as string).getTime()) < DAY_MS);
  const recorded = [...input.cycles]
    .filter((cycle) => inYear(cycle.cycleNumber) && !ahead.has(cycle.cycleNumber) && !listed(cycle))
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
          : subscriptionMonthName(input.registeredAt, cycle.cycleNumber, locale, tz),
        fragrance: skipped ? null : cycle.name?.trim() || item?.name || cycle.sku?.trim() || null,
        gift: skipped ? null : cycleGiftName(cycle),
        imageUrl: skipped ? null : cycle.imageUrl?.trim() || item?.imageUrl || null,
        billingDate: null,
        payment,
        orderNumber: skipped ? null : cycle.orderNumber?.trim() || null,
        orderId,
        boxCancelled: cycle.boxCancelled === true,
        delivery: deliveryFromCycle(cycle),
        orderState: orderStateOf(cycle, skipped),
        trackHref: skipped || !orderId ? null : subscriptionOrderTrackHref({ orderId }),
        shipmentStatus: skipped ? null : cycle.shipmentStatus?.trim() || null,
        trackingNumber: skipped ? null : cycle.trackingNumber?.trim() || null,
        trackingUrl: skipped || !trackingUrl || !/^https?:\/\//i.test(trackingUrl) ? null : trackingUrl,
      };
    });
  const coming = input.upcoming.map((row) => {
    const item = row.fragrance ? catalogueItem(input.queue, input.surpriseSchedule, row.fragrance) : null;
    // Finding 8: a box after an open-ended pause has no date yet: it still counts as a month to come.
    const afterResume = row.status === "AFTER_RESUME" || !row.date;
    return {
      label: row.date ? monthNameOf(row.date, locale, tz) : "",
      afterResume,
      boxNumber: row.cycleNumber,
      fragrance: row.fragrance ? item?.name || row.fragrance.name || row.fragrance.sku : null,
      // The gift is chosen when the box is charged: nothing is promised for a coming month.
      gift: null,
      // The backend sends each coming box's own photo (the planner may take it from the pool).
      imageUrl: row.fragrance?.imageUrl?.trim() || item?.imageUrl || null,
      billingDate: row.status === "UPCOMING" ? row.date : null,
      payment: (row.status === "UPCOMING" || afterResume ? "UPCOMING" : row.status) as TrackerPaymentStatus,
      orderNumber: null,
      orderId: null,
      delivery: "NOT_CREATED" as TrackerDeliveryStatus,
      orderState: null,
      trackHref: null,
      shipmentStatus: null,
      trackingNumber: null,
      trackingUrl: null,
    };
  });
  return [...recorded, ...coming].map((row, index) => ({ month: index + 1, ...row }));
}

/** What the month list reads of an agreement; its months may come from a fresher read (the tracker's). */
export type AgreementMonthsInput = Pick<
  SubscriptionDetail,
  "selectionMode" | "status" | "billingEnabled" | "nextBillingAt" | "nextChargeAt" | "registeredAt" | "queue" | "surpriseSchedule" | "upcomingMonths" | "planYear"
> & {
  billingCycles?: Array<SubscriptionCycleSnapshot & { periodStart?: string | null; variantId?: string | null }>;
};

export function monthsFromAgreement(
  detail: AgreementMonthsInput,
  locale: string,
  /** The market's time zone (F69: required, so a caller can't fall back to UTC month names). */
  timeZone: string,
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
      planYear: detail.planYear ?? null,
    });
  }
  return buildSubscriptionMonths({
    mode: detail.selectionMode,
    status: detail.status,
    billingEnabled: detail.billingEnabled,
    // The next charge (after the pause, while paused), not the stored billing day; the agreement
    // answer always carries it (J7).
    nextBillingAt: detail.nextChargeAt,
    registeredAt: detail.registeredAt,
    queue: queueRows(detail.queue),
    surpriseSchedule: detail.surpriseSchedule,
    cycles: detail.billingCycles,
    locale,
    timeZone,
  });
}

/**
 * Finding 8: a box after an open-ended pause has no month name (no date until resumed): it is
 * named by its box number in the plan year ("Box 6").
 */
export function withBoxLabels(rows: SubscriptionMonthRow[], t: Translator): SubscriptionMonthRow[] {
  return rows.map((row) => {
    if (row.label) return row;
    const number = row.boxNumber ?? row.month;
    return { ...row, label: t("subs.tracker.boxNumber", { number: ((number - 1) % 12) + 1 }) };
  });
}
