import type { StoreSchema } from "@/lib/api/storeApi";
import type { AccountStatusTone } from "@/features/account/components/AccountStatus";
import { englishTranslator, type MessageKey, type Translator } from "@/lib/i18n/messages";
import { intlLocale } from "@/lib/i18n/locales";

/**
 * Shared order vocabulary for Purchase History, order detail and tracking.
 * Wording lives in `src/messages/*.json`; each function takes the page's
 * translator (English by default).
 */

export type StatusDisplay = { label: string; tone: AccountStatusTone };

function sentenceCase(value: string): string {
  const cleaned = value.replace(/_/g, " ").trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}


/**
 * Where an order is for its customer, as the server decides it for every surface (UAE-G460):
 * the tracker step (null once it left the delivery path, `stopped` says why), whether it is still
 * under way, whether it waits for payment, and its card's one button. No status table here.
 */
export type StoppedOrderKind = StoreSchema<"StorefrontOrderStopped">;

/** Generated from the backend's OpenAPI document (verification V12): never kept by hand. */
export type CustomerOrderState = StoreSchema<"StorefrontCustomerOrderStateDto">;

/** Why an order left the delivery path; an unexplained stop reads as "not delivered" (`OTHER`). */
export function stoppedOrderKind(state: Pick<CustomerOrderState, "stopped">): StoppedOrderKind {
  return state.stopped ?? "OTHER";
}

/**
 * What an order's status pill says, before any wording: awaiting payment first, then why it left
 * the delivery path, then the tracker step. Every brand words `kind` in its own copy.
 */
export type CustomerOrderStatusKind = "PAYMENT_PENDING" | StoppedOrderKind | OrderProgressStepName;

const STOPPED_TONE: Record<StoppedOrderKind, AccountStatusTone> = {
  CANCELLED: "danger",
  REFUND_PENDING: "warning",
  REFUNDED: "muted",
  REVIEW: "warning",
  FAILED: "danger",
  OTHER: "muted",
};

const STEP_TONE: readonly AccountStatusTone[] = ["muted", "accent", "accent", "accent", "success"];

/** The order's status and its tone, from the state the server decided for the customer. */
export function customerOrderStatus(state: CustomerOrderState): { kind: CustomerOrderStatusKind; tone: AccountStatusTone } {
  // A bank transfer on its way (ST-22) waits for its payment too, with nothing more to press.
  if (state.payable || state.note === "AWAITING_TRANSFER") return { kind: "PAYMENT_PENDING", tone: "warning" };
  if (state.progressStep == null) {
    const stopped = stoppedOrderKind(state);
    return { kind: stopped, tone: STOPPED_TONE[stopped] };
  }
  return { kind: ORDER_PROGRESS_STEPS[state.progressStep], tone: STEP_TONE[state.progressStep] };
}

/** Swiss Arabian's words for each status: the pill label and the order card's headline. */
const STATUS_WORDS: Record<CustomerOrderStatusKind, { label: MessageKey; headline: MessageKey }> = {
  PAYMENT_PENDING: { label: "orders.status.PAYMENT_PENDING", headline: "orders.headline.PAYMENT_PENDING" },
  CANCELLED: { label: "orders.status.CANCELLED", headline: "orders.headline.CANCELLED" },
  REFUND_PENDING: { label: "orders.status.REFUND_PENDING", headline: "orders.headline.REFUND_PENDING" },
  REFUNDED: { label: "orders.status.REFUNDED", headline: "orders.headline.REFUNDED" },
  REVIEW: { label: "orders.status.MANUAL_REVIEW", headline: "orders.headline.MANUAL_REVIEW" },
  FAILED: { label: "orders.status.FAILED", headline: "orders.headline.FAILED" },
  OTHER: { label: "orders.status.NOT_DELIVERED", headline: "orders.headline.notDelivered" },
  Placed: { label: "orders.step.placed", headline: "orders.headline.preparing" },
  Confirmed: { label: "orders.step.confirmed", headline: "orders.headline.preparing" },
  Preparing: { label: "orders.step.preparing", headline: "orders.headline.preparing" },
  Shipped: { label: "orders.step.shipped", headline: "orders.headline.onTheWay" },
  Delivered: { label: "orders.step.delivered", headline: "orders.headline.DELIVERED" },
};

/**
 * An order's label, tone and headline in Swiss Arabian's words (`customerOrderStatus`). Every
 * surface uses this instead of the raw order status.
 */
export function customerOrderStatusDisplay(
  state: CustomerOrderState,
  t: Translator = englishTranslator,
): StatusDisplay & { headline: string } {
  const { kind, tone } = customerOrderStatus(state);
  const words = STATUS_WORDS[kind];
  // A closed order that was shipped with no proof of delivery (verification V1): it is not on its
  // way any more, it was shipped.
  const headline =
    state.note === "READY_TO_COLLECT"
      ? "orders.headline.readyToCollect"
      : kind === "Shipped" && !state.active
        ? "orders.headline.shipped"
        : words.headline;
  return { label: t(words.label), tone, headline: t(headline) };
}

const NOTE_TONE: Record<NonNullable<CustomerOrderState["note"]>, AccountStatusTone> = {
  RETURN_REQUESTED: "warning",
  RETURN_IN_PROGRESS: "warning",
  EXCHANGE_IN_PROGRESS: "warning",
  SEVERAL_REQUESTS: "warning",
  REFUND_IN_PROGRESS: "warning",
  READY_TO_COLLECT: "success",
  AWAITING_TRANSFER: "warning",
  PARTLY_REFUNDED: "muted",
  REFUNDED: "muted",
};

/**
 * What else is going on beside the status (an open return or exchange, a refund), so the orders
 * list says what the return and refund pages say. Null when the status says it all.
 */
export function customerOrderNote(
  state: Pick<CustomerOrderState, "note">,
  t: Translator = englishTranslator,
): StatusDisplay | null {
  if (!state.note) return null;
  const tone = NOTE_TONE[state.note];
  return tone ? { label: t(`orders.note.${state.note}`), tone } : null;
}

/** The note as text after a status word: " · Partly refunded", or nothing. */
export function customerOrderNoteText(state: Pick<CustomerOrderState, "note">, t: Translator): string {
  const note = customerOrderNote(state, t);
  return note ? ` · ${note.label}` : "";
}

/** Status and note in one line, for lists without pills: "Delivered · Partly refunded". */
export function customerOrderStatusText(state: CustomerOrderState, t: Translator): string {
  return customerOrderStatusDisplay(state, t).label + customerOrderNoteText(state, t);
}

// ─── Delivery progress ───────────────────────────────────────────────────────

export const ORDER_PROGRESS_STEPS = [
  "Placed",
  "Confirmed",
  "Preparing",
  "Shipped",
  "Delivered",
] as const;

export type OrderProgressStepName = (typeof ORDER_PROGRESS_STEPS)[number];

/** `ORDER_PROGRESS_STEPS` in `src/messages/*.json`. */
export const ORDER_PROGRESS_STEP_KEYS: readonly MessageKey[] = [
  "orders.step.placed",
  "orders.step.confirmed",
  "orders.step.preparing",
  "orders.step.shipped",
  "orders.step.delivered",
];

/** The tracker step, or -1 once the order has left the delivery path. */
export function orderProgressStep(state: Pick<CustomerOrderState, "progressStep">): number {
  return state.progressStep ?? -1;
}

/** A tracker step's state: passed, the one the order is at now, or still ahead. */
export type OrderProgressStepState = "done" | "current" | "upcoming";

/**
 * Each tracker step's state for an order at `currentStep` (`orderProgressStep`): the steps before
 * it are done, the step itself is current (the order is at it, not past it), the rest are ahead.
 * Both brands draw their trackers from this.
 */
export function orderProgressStepStates(
  currentStep: number,
): Array<{ step: OrderProgressStepName; state: OrderProgressStepState }> {
  return ORDER_PROGRESS_STEPS.map((step, index) => ({
    step,
    state: index < currentStep ? "done" : index === currentStep ? "current" : "upcoming",
  }));
}

// Calm wording: a review is usually a routine check, not a problem with the order.
const STOPPED_MESSAGE: Record<StoppedOrderKind, MessageKey> = {
  CANCELLED: "orders.stopped.cancelled",
  REFUND_PENDING: "orders.stopped.refundPending",
  REFUNDED: "orders.stopped.refunded",
  REVIEW: "orders.stopped.review",
  FAILED: "orders.stopped.failed",
  OTHER: "orders.stopped.other",
};

/** Why the order has no delivery progress, in the page's words. */
export function stoppedOrderMessage(
  state: Pick<CustomerOrderState, "stopped">,
  t: Translator = englishTranslator,
): string {
  return t(STOPPED_MESSAGE[stoppedOrderKind(state)]);
}

/**
 * The delivery date to show, from the server's customer state (verification V6): "Delivered on"
 * only for an order at the Delivered step (its date is the order's own delivery fact), the
 * estimate only while the order is still on its way, the last day to collect a parcel that waits at
 * its pickup point, nothing otherwise. Never the raw status.
 */
export function deliveryDateFact(summary: {
  customerState: Pick<CustomerOrderState, "progressStep" | "active">;
  deliveredAt: string | null;
  estimatedDeliveryAt: string | null;
  shipments?: ReadonlyArray<{ deliveryMethod?: { collectBy?: string | null } | null }>;
}): { kind: "delivered" | "estimate" | "collectBy"; at: string } | null {
  const { progressStep, active } = summary.customerState;
  if (progressStep === 4) return summary.deliveredAt ? { kind: "delivered", at: summary.deliveredAt } : null;
  if (active && summary.estimatedDeliveryAt) return { kind: "estimate", at: summary.estimatedDeliveryAt };
  const lastDays = (summary.shipments ?? []).flatMap((shipment) => shipment.deliveryMethod?.collectBy ?? []);
  // Several parcels waiting: the one that goes back first.
  if (active && lastDays.length) return { kind: "collectBy", at: lastDays.reduce((a, b) => (Date.parse(b) < Date.parse(a) ? b : a)) };
  return null;
}

/** The day an order on its way should arrive by, from the days promised at checkout; null when none was. */
export function orderArrivalDate(order: {
  customerState: Pick<CustomerOrderState, "progressStep" | "active">;
  estimatedDeliveryAt?: string | null;
}): string | null {
  const fact = deliveryDateFact({ ...order, deliveredAt: null, estimatedDeliveryAt: order.estimatedDeliveryAt ?? null });
  return fact?.at ?? null;
}

/**
 * Bottles in an order (sum of quantities), as the emails count them. The
 * tracking API's `itemCount` counts order lines, so units come from the
 * shipments' items when there are any.
 */
export function trackingUnitCount(summary: {
  itemCount: number;
  shipments: Array<{ items?: Array<{ quantity: string }> | null }>;
}): number {
  const units = summary.shipments
    .flatMap((shipment) => shipment.items ?? [])
    .reduce((sum, item) => sum + (Number.parseInt(item.quantity, 10) || 1), 0);
  return Math.max(units, summary.itemCount);
}

// ─── Dates ───────────────────────────────────────────────────────────────────

export function formatOrderDate(
  iso: string | null | undefined,
  {
    time = false,
    long = false,
    timeZone,
    locale = "en",
  }: {
    time?: boolean;
    long?: boolean;
    /** The page market's time zone (`useMarketTimeZone()`): required, so server and browser agree. */
    timeZone: string;
    locale?: string;
  },
): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  // The market's time zone, so server, browser and the emails agree.
  const options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: long ? "long" : "short",
    day: "numeric",
    timeZone,
  };
  // English keeps the "en-AE" format; other languages use their own.
  const tag = locale === "en" ? "en-AE" : intlLocale(locale);
  return time
    ? date.toLocaleString(tag, { ...options, hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString(tag, options);
}

// ─── Order timeline ──────────────────────────────────────────────────────────

/**
 * Backend order events are written for operators ("Payment webhook reconciled
 * SESSION_CREATED -> PAID", "Shipment created locally", a repeated "Payment
 * confirmed"). Map each to shopper wording, or drop it when it isn't news.
 */
function orderEventKey(eventType: string, title: string | null): MessageKey | null {
  const t = (title ?? "").toLowerCase();
  switch (eventType) {
    case "ORDER_CREATED":
      return "orders.event.placed";
    case "PAYMENT_STATUS_CHANGED":
      if (t.includes("provider execution")) return null;
      if (t.includes("fully refunded")) return "orders.event.refunded";
      if (t.includes("partially refunded")) return "orders.event.partlyRefunded";
      if (t.includes("refund")) return "orders.event.refundUpdate";
      if (t.includes("fail") || t.includes("declin")) return "orders.event.paymentFailed";
      if (t.includes("confirm") || t.includes("paid") || t.includes("captur")) return "orders.event.paymentConfirmed";
      if (t.includes("authoriz")) return "orders.event.paymentAuthorized";
      if (t.includes("initiat")) return "orders.event.paymentStarted";
      if (t.includes("pending")) return null;
      return "orders.event.paymentUpdated";
    case "CANCELLATION_WINDOW_STARTED":
      return "orders.event.processing";
    case "CANCELLATION_WINDOW_ENDED":
      return "orders.event.confirmed";
    case "FULFILLMENT_STATUS_CHANGED":
      // A cancel stops fulfilment ("Fulfillment readiness blocked"): not news, and never "preparing".
      if (t.includes("blocked") || t.includes("cancel")) return null;
      if (t.includes("deliver")) return "orders.event.delivered";
      if (t.includes("ship")) return "orders.event.shipped";
      return "orders.event.preparing";
    case "SHIPMENT_UPDATED":
      if (t.includes("deliver")) return "orders.event.delivered";
      if (t.includes("out for delivery")) return "orders.event.outForDelivery";
      if (t.includes("transit")) return "orders.event.onTheWay";
      if (t.includes("ready to collect")) return "orders.tracking.readyToCollect";
      return "orders.event.shipmentCreated";
    case "CANCELLED":
      // Some items cancelled by the customer, or removed by us: the order itself goes on.
      if (t.includes("items cancelled") || t.includes("items removed")) return "orders.event.itemsCancelled";
      return "orders.event.cancelled";
    case "REFUND_REQUESTED":
      return "orders.event.refundRequested";
    case "REFUND_UPDATED":
      return "orders.event.refundUpdated";
    case "STATUS_CHANGED":
      // The parcel came back and goes out again.
      return t.includes("ready to ship again") ? "orders.event.preparing" : null;
    default:
      return null;
  }
}

function orderEventLabel(eventType: string, title: string | null, translate: Translator): string | null {
  const key = orderEventKey(eventType, title);
  if (key) return translate(key);
  // These titles are written for staff ("Order status changed to IN_TRANSIT", "Bag returned to the
  // shopper"), and the milestone has its own entry. Unknown events carry the backend's own title.
  if (["STATUS_CHANGED", "PAYMENT_STATUS_CHANGED", "FULFILLMENT_STATUS_CHANGED"].includes(eventType)) return null;
  return title ? sentenceCase(title) : null;
}

export type OrderTimelineEntry = { key: string; label: string; occurredAt: string };

/** Oldest first, one entry per milestone. */
export function customerOrderTimeline(
  events: Array<{ eventType: string; title: string | null; occurredAt: string }>,
  t: Translator = englishTranslator,
): OrderTimelineEntry[] {
  const sorted = [...events].sort(
    (a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt),
  );
  const seen = new Set<string>();
  const entries: OrderTimelineEntry[] = [];
  for (const event of sorted) {
    const label = orderEventLabel(event.eventType, event.title, t);
    if (!label || seen.has(label)) continue;
    seen.add(label);
    entries.push({ key: `${event.eventType}-${event.occurredAt}`, label, occurredAt: event.occurredAt });
  }
  return entries;
}

// ─── Shipment tracking ───────────────────────────────────────────────────────

/**
 * What a shipment or carrier status means to a shopper. Shipment statuses
 * (CREATE_QUEUED, LABEL_CREATED …) and carrier event statuses (INFO_RECEIVED,
 * ARRIVED_AT_HUB …) both map here; each brand words the keys in its languages.
 */
export const TRACKING_STATUS_KEYS = [
  "preparing",
  "created",
  "awaitingPickup",
  "pickedUp",
  "inTransit",
  "outForDelivery",
  "readyToCollect",
  "delivered",
  "failedAttempt",
  "notCollected",
  "delayed",
  "returning",
  "returned",
  "cancelled",
  "update",
] as const;

export type TrackingStatusKey = (typeof TRACKING_STATUS_KEYS)[number];

const TRACKING_STATUS: Record<string, TrackingStatusKey> = {
  // The shipment before the courier has it.
  DRAFT: "preparing",
  PENDING_CANCELLATION_WINDOW: "preparing",
  READY_TO_CREATE: "preparing",
  CREATE_QUEUED: "preparing",
  CREATING: "preparing",
  CREATED: "created",
  LABEL_CREATED: "created",
  INFO_RECEIVED: "created",
  PENDING: "awaitingPickup",
  PICKUP_SCHEDULED: "awaitingPickup",
  PICKED_UP: "pickedUp",
  IN_TRANSIT: "inTransit",
  ARRIVED_AT_HUB: "inTransit",
  OUT_FOR_DELIVERY: "outForDelivery",
  READY_FOR_PICKUP: "readyToCollect",
  DELIVERED: "delivered",
  FAILED_DELIVERY: "failedAttempt",
  FAILED_ATTEMPT: "failedAttempt",
  EXCEPTION: "delayed",
  DELAYED: "delayed",
  MANUAL_REVIEW: "delayed",
  LOST: "delayed",
  DAMAGED: "delayed",
  FAILED: "delayed",
  RTO_INITIATED: "returning",
  RTO_IN_TRANSIT: "returning",
  RETURN_TO_SENDER: "returning",
  RTO_COMPLETED: "returned",
  RETURNED: "returned",
  CANCEL_REQUESTED: "cancelled",
  CANCELLED: "cancelled",
};

/**
 * Never a raw code: an unknown status is a plain "shipment update". `collected` = the shopper fetches the parcel
 * from a pickup point, where nobody attempts a delivery: it was not collected in time.
 */
export function trackingStatusKey(status?: string | null, collected = false): TrackingStatusKey {
  const key = TRACKING_STATUS[status?.trim().toUpperCase() ?? ""] ?? "update";
  return collected && key === "failedAttempt" ? "notCollected" : key;
}

const STILL_COMING = new Set<TrackingStatusKey>([
  "preparing", "created", "awaitingPickup", "pickedUp", "inTransit", "outForDelivery", "failedAttempt", "update",
]);

/** Whether this parcel can still arrive, so "Arriving by …" is not shown on one that is there, came back, was lost or is late. */
export function shipmentStillComing(status?: string | null): boolean {
  return STILL_COMING.has(trackingStatusKey(status));
}

/** Each tracking status's wording: `orders.tracking.<key>` in `src/messages/*.json`. */
function trackingStatusLabel(key: TrackingStatusKey, t: Translator = englishTranslator): string {
  return t(`orders.tracking.${key}` as MessageKey);
}

export function shipmentStatusLabel(status?: string | null, t: Translator = englishTranslator, collected = false): string {
  if (!status) return "";
  return trackingStatusLabel(trackingStatusKey(status, collected), t);
}

/** Operator notes and system codes that shouldn't reach shoppers. */
const INTERNAL_TEXT = [
  /webhook/i,
  /->/,
  /reconcil/i,
  /session_created/i,
  /locally/i,
  /provider/i,
  /worker/i,
  /queued/i,
  /platform/i,
  /simulat/i,
  /synthetic/i,
  /smoke/i,
  /dev[- ]?only/i,
  /dummy/i,
  // A bare system code (LOCAL_SIMULATION, SMOKE_CREATED, DELIVERED).
  /^[A-Z0-9]+(?:_[A-Z0-9]+)*$/,
  // A courier status with its number (RedBox "Delivered:601").
  /^[\w-]+:\d+$/,
];

function isCustomerFacing(text?: string | null): text is string {
  const value = text?.trim();
  return Boolean(
    value &&
      // A carrier's numeric status ("100") is not a note.
      /\p{L}/u.test(value) &&
      !INTERNAL_TEXT.some((pattern) => pattern.test(value)),
  );
}

/**
 * Events staff record in the admin ("Ops-entered tracking", "Ops-marked
 * delivered") carry the staff member's reason as their description. The API
 * has no customer-visible flag, so that text never reaches the shopper.
 */
function isStaffEvent(title?: string | null): boolean {
  return /^ops[- ]/i.test(title?.trim() ?? "");
}

export type TrackingHistoryEntry = {
  key: string;
  /** What happened, for the brand to word in the shopper's language. */
  status: TrackingStatusKey;
  /** Wording of `status` (English unless a translator is given). */
  label: string;
  /** The carrier's own note, when it is meant for shoppers. */
  detail: string | null;
  location: string | null;
  occurredAt: string;
};

function eventTime(value: string): number {
  const time = Date.parse(value);
  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time;
}

/** Carrier events for one shipment: newest first, noise and repeats removed. */
export function trackingHistory(
  events: Array<{
    eventStatus: string;
    eventTime: string;
    title: string | null;
    description: string | null;
    location: string | null;
  }>,
  t: Translator = englishTranslator,
  collected = false,
): TrackingHistoryEntry[] {
  // Oldest first (stable), so a repeated status keeps its first occurrence.
  const sorted = events
    .map((event, index) => ({ event, index }))
    .sort((a, b) => eventTime(a.event.eventTime) - eventTime(b.event.eventTime) || a.index - b.index)
    .map(({ event }) => event);
  const seen = new Set<string>();
  const entries: TrackingHistoryEntry[] = [];
  for (const event of sorted) {
    const status = trackingStatusKey(event.eventStatus, collected);
    const staff = isStaffEvent(event.title);
    // Carriers often send "STATUS: note" as the title; keep just the note.
    const carrierNote =
      !staff && event.title?.includes(":") ? event.title.split(":").slice(1).join(":").trim() : null;
    const detail = staff
      ? null
      : isCustomerFacing(carrierNote)
        ? carrierNote
        : isCustomerFacing(event.description)
          ? event.description.trim()
          : null;
    const dedupeKey = `${status}|${detail ?? ""}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    entries.push({
      key: `${event.eventStatus}-${event.eventTime}-${entries.length}`,
      status,
      label: trackingStatusLabel(status, t),
      detail,
      location: isCustomerFacing(event.location) ? event.location.trim() : null,
      occurredAt: event.eventTime,
    });
  }
  return entries.reverse();
}
