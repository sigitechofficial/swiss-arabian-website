"use client";

import {
  deliveryDateFact,
  orderProgressStep,
  stoppedOrderKind,
  trackingHistory,
  trackingStatusKey,
  type CustomerOrderState,
  type StoppedOrderKind,
  type TrackingStatusKey,
} from "@/features/orders/utils/orderStatus";
import { pickupPointLine } from "@/features/checkout/utils/pickupPointText";
import { ParcelWaitingLines } from "@/features/tracking/components/ParcelWaitingLines";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { OrderTrackingSummary, OrderTrackingTimeline } from "@/features/tracking/api/orderTracking.service";
import { useSapilCopy, type SapilTranslator } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { useSapilDate } from "../commerce/shared";

/** The tracker position, as the server decided it from the order and its parcels (UAE-G460). */
export function trackingStep(summary: Pick<OrderTrackingSummary, "customerState">): number {
  return orderProgressStep(summary.customerState);
}

const SHIP_KEY: Record<TrackingStatusKey, SapilCopyKey> = {
  preparing: "account.shipPreparing",
  created: "account.shipCreated",
  awaitingPickup: "account.shipAwaitingPickup",
  pickedUp: "account.shipPickedUp",
  inTransit: "account.shipInTransit",
  outForDelivery: "account.shipOutForDelivery",
  readyToCollect: "account.shipReadyToCollect",
  delivered: "account.shipDelivered",
  failedAttempt: "account.shipFailedAttempt",
  notCollected: "account.shipNotCollected",
  delayed: "account.shipDelayed",
  returning: "account.shipReturning",
  returned: "account.shipReturned",
  cancelled: "account.shipCancelled",
  update: "account.shipUpdate",
};

/** A shipment or carrier status in the shopper's words (never the raw code). */
export function shipmentStatusText(t: SapilTranslator, status: string | null | undefined, collected = false): string {
  return t(SHIP_KEY[trackingStatusKey(status, collected)]);
}

const STOPPED_KEY: Record<StoppedOrderKind, SapilCopyKey> = {
  CANCELLED: "account.stoppedCancelled",
  REFUND_PENDING: "account.stoppedRefundPending",
  REFUNDED: "account.stoppedRefunded",
  REVIEW: "account.stoppedReview",
  FAILED: "account.stoppedFailed",
  OTHER: "account.stoppedOther",
};

/** Why an order has no delivery progress, calmly, in Sapil's words (the shared `stoppedOrderKind`). */
export function stoppedText(t: SapilTranslator, state: Pick<CustomerOrderState, "stopped">): string {
  return t(STOPPED_KEY[stoppedOrderKind(state)]);
}

const HIGHLIGHT_LABEL = {
  delivered: "account.odDeliveredLabel",
  estimate: "account.odEtaLabel",
  collectBy: "account.odCollectByLabel",
} as const satisfies Record<NonNullable<ReturnType<typeof deliveryDateFact>>["kind"], SapilCopyKey>;

/** "Delivered on …" once delivered, the last day for a parcel waiting to be collected, else the estimated date; none once delivered without a date. */
export function useDeliveryHighlight() {
  const t = useSapilCopy();
  const date = useSapilDate();
  return (summary: Pick<OrderTrackingSummary, "customerState" | "deliveredAt" | "estimatedDeliveryAt" | "shipments"> | null) => {
    const fact = summary ? deliveryDateFact(summary) : null;
    if (!fact) return null;
    return {
      label: t(HIGHLIGHT_LABEL[fact.kind]),
      value: date(fact.at, { weekday: "short", day: "numeric", month: "short" }),
    };
  };
}

/** Shipments (carrier link, tracking number) and the carrier's event history, newest first. */
export function TrackingDetails({
  summary,
  timeline,
}: {
  summary: OrderTrackingSummary;
  timeline?: OrderTrackingTimeline | null;
}) {
  const t = useSapilCopy();
  const shopT = useShopCopy();
  const date = useSapilDate();
  const collected = summary.shipments.some((shipment) => shipment.deliveryMethod?.pickupPoint);
  const events = timeline?.timeline?.length ? trackingHistory(timeline.timeline, undefined, collected) : [];
  if (!summary.shipments.length && !events.length) return null;
  return (
    <section id="tracking" className="bg-sapil-white rounded-[24px] py-[24px] px-[26px] mb-[20px] max-900:p-[20px]" aria-labelledby="od-tracking">
      <h2 id="od-tracking" className="font-sapil-sans font-[500] text-[18px] leading-[normal] mb-[10px]">
        {t("account.odHistory")}
      </h2>
      {summary.shipments.map((shipment) => (
        <div key={shipment.shipmentId} className="flex items-center justify-between gap-[12px] flex-wrap py-[10px] border-b border-sapil-line text-[14px]">
          <span>
            <b className="font-[500]">{t("account.odShipment", { number: shipment.shipmentNumber })}</b>
            <span className="text-sapil-ink-2">
              {" · "}
              {shipment.shippingPartner.displayName ? `${shipment.shippingPartner.displayName} · ` : null}
              {shipmentStatusText(t, shipment.status, Boolean(shipment.deliveryMethod?.pickupPoint))}
            </span>
            {shipment.deliveryMethod?.pickupPoint ? (
              <small className="block text-[13px] text-sapil-muted">{pickupPointLine(shipment.deliveryMethod.pickupPoint, shopT)}</small>
            ) : null}
            <ParcelWaitingLines deliveryMethod={shipment.deliveryMethod} className="text-[13px] text-sapil-muted" />
            {shipment.trackingNumber ? (
              <small className="block text-[13px] text-sapil-muted">
                {t("account.odTrackingNumber", { number: shipment.trackingNumber })}
              </small>
            ) : null}
          </span>
          {shipment.trackingUrl ? (
            <a
              href={shipment.trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-[500] text-[14px] border-b border-current pb-[2px] hover:text-sapil-accent"
            >
              {t("account.odCarrierLink")}
            </a>
          ) : null}
        </div>
      ))}
      {events.length ? (
        <ol className="list-none mt-[12px]">
          {events.map((entry) => (
            <li key={entry.key} className="grid grid-cols-[140px_minmax(0,1fr)] gap-[12px] py-[8px] text-[14px] max-900:grid-cols-[minmax(0,1fr)] max-900:gap-[2px]">
              <span className="text-sapil-muted">{date(entry.occurredAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
              <span>
                <b className="font-[500]">{t(SHIP_KEY[entry.status])}</b>
                {entry.detail ? <span className="text-sapil-ink-2"> · {entry.detail}</span> : null}
                {entry.location ? <small className="block text-[12px] text-sapil-muted">{entry.location}</small> : null}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
