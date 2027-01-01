"use client";

import { ParcelWaitingLines } from "./ParcelWaitingLines";
import { pickupPointLine } from "@/features/checkout/utils/pickupPointText";
import { titleWords } from "@/lib/i18n/wordCase";
import { nameInLanguage } from "@/lib/i18n/nameByLanguage";
import type { ReactNode } from "react";
import { CalendarCheck, Check, ChevronDown, Truck } from "lucide-react";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  ORDER_PROGRESS_STEP_KEYS,
  customerOrderTimeline,
  deliveryDateFact,
  formatOrderDate,
  orderProgressStep,
  orderProgressStepStates,
  shipmentStatusLabel,
  shipmentStillComing,
  stoppedOrderMessage,
  trackingHistory,
} from "@/features/orders/utils/orderStatus";
import {
  accountPanel,
  accountPanelBody,
  accountPanelHead,
  accountPanelTitle,
  orderEvent,
  orderEventDot,
  orderEventLine,
  orderEventRail,
  orderEventTime,
  orderEventTitle,
  orderEvents,
  orderFact,
  orderFactLabel,
  orderFactNote,
  orderFactValue,
  orderFacts,
  orderLineMeta,
  orderLineName,
  orderShipment,
  orderShipmentCta,
} from "@/styles/accountChrome";
import {
  trackFactIcon,
  trackStep,
  trackStepDot,
  trackStepLabel,
  trackStepLine,
  trackStepRail,
  trackSteps,
} from "@/styles/orderDetailChrome";
import type {
  OrderTrackingSummary,
  OrderTrackingTimeline,
  TrackingEvent,
} from "../api/orderTracking.service";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";

function TrackingCard({
  title,
  flush = false,
  children,
}: {
  title: string;
  /** The body brings its own padding (stepper, shipment rows). */
  flush?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={accountPanel}>
      <header className={accountPanelHead}>
        <h2 className={accountPanelTitle}>{title}</h2>
      </header>
      {flush ? children : <div className={accountPanelBody}>{children}</div>}
    </section>
  );
}

function ProgressStepper({ step }: { step: number }) {
  const t = useShopCopy();
  const last = ORDER_PROGRESS_STEP_KEYS.length - 1;
  return (
    <ol className={trackSteps} aria-label={t("track.progress")}>
      {orderProgressStepStates(step).map(({ step: name, state }, idx) => {
        const key = ORDER_PROGRESS_STEP_KEYS[idx];
        const label = t(key);
        // The last stop reached (Delivered) is finished, not waiting: it shows a check like the others.
        const finished = state === "done" || (state === "current" && idx === last);
        return (
          <li key={name} className={trackStep} aria-current={state === "current" ? "step" : undefined}>
            <div className={trackStepRail} aria-hidden="true">
              <span className={trackStepLine} data-on={state !== "upcoming"} data-edge={idx === 0} />
              <span className={trackStepDot} data-state={state}>
                {finished ? <Check size={16} strokeWidth={2.6} /> : idx + 1}
              </span>
              <span className={trackStepLine} data-on={state === "done"} data-edge={idx === last} />
            </div>
            <span className={trackStepLabel} data-state={state}>
              {label}
              <span className="sr-only">
                {state === "current" ? t("track.stepCurrent") : state === "done" ? t("track.stepDone") : t("track.stepNext")}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function DeliveryEstimate({ summary }: { summary: OrderTrackingSummary }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const fact = deliveryDateFact(summary);
  if (fact?.kind === "delivered") {
    return <p className={orderFactValue}>{formatOrderDate(fact.at, { long: true, locale, timeZone })}</p>;
  }
  if (fact?.kind === "estimate") {
    return <p className={orderFactValue}>{t("track.byDate", { date: formatOrderDate(fact.at, { long: true, locale, timeZone }) })}</p>;
  }
  if (fact?.kind === "collectBy") {
    return <p className={orderFactValue}>{formatOrderDate(fact.at, { time: true, long: true, locale, timeZone })}</p>;
  }
  if (summary.customerState.note === "READY_TO_COLLECT") {
    return <p className={orderFactValue}>{t("orders.note.READY_TO_COLLECT")}</p>;
  }
  if (summary.customerState.progressStep === 4) {
    return <p className={orderFactValue}>{t("orders.tracking.delivered")}</p>;
  }
  // Handed to the courier with no date (V28): "once your order ships" would contradict Shipped.
  if (summary.customerState.progressStep === 3) {
    return (
      <p className={orderFactNote}>
        {summary.customerState.active ? t("track.dateFromCourier") : t("track.deliveryNotConfirmed")}
      </p>
    );
  }
  return <p className={orderFactNote}>{t("track.dateLater")}</p>;
}

export function OrderTrackingPanel({
  summary,
  timeline,
  children,
}: {
  summary: OrderTrackingSummary;
  /** Full per-shipment event history; without it each shipment shows its latest event. */
  timeline?: OrderTrackingTimeline | null;
  /** Shown between the progress card and the shipment history (the account page puts the items here). */
  children?: ReactNode;
}) {
  const collected = summary.shipments.some((shipment) => shipment.deliveryMethod?.pickupPoint);
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const step = orderProgressStep(summary.customerState);
  const eventsByShipment = new Map<string, TrackingEvent[]>(
    (timeline?.shipments ?? []).map((s) => [s.shipmentId, s.events]),
  );
  const orderEventsList = customerOrderTimeline(summary.timeline ?? [], t);

  return (
    <div id="tracking" className="flex min-w-0 scroll-mt-40 flex-col gap-5">
      <TrackingCard title={t("track.progress")} flush={step >= 0}>
        {step >= 0 ? (
          <>
            <ProgressStepper step={step} />
            {/* Delivery date and the carrier's latest word share the card, so neither sits in a near-empty box. */}
            <div className={orderFacts}>
              <div className={`${orderFact} flex items-start gap-3`}>
                <span className={trackFactIcon} aria-hidden="true">
                  <CalendarCheck size={18} strokeWidth={1.7} />
                </span>
                <div className="min-w-0">
                <p className={orderFactLabel}>
                  {/* The same rule as the date below (deliveryDateFact): the server's step, never the raw status. */}
                  {deliveryDateFact(summary)?.kind === "collectBy"
                    ? t("track.collectByLabel")
                    : summary.customerState.progressStep === 4
                    ? summary.deliveredAt
                      ? t("track.deliveredOn")
                      : t("orders.delivery")
                    : summary.customerState.active && summary.customerState.note !== "READY_TO_COLLECT"
                      ? t("track.estimated")
                      : t("orders.delivery")}
                </p>
                <DeliveryEstimate summary={summary} />
                </div>
              </div>
              {/* A delivered order the courier sent nothing about has nothing to add after "Delivered on" (J-UX1). */}
              {summary.latestTrackingStatus || summary.customerState.progressStep !== 4 ? (
                <div className={`${orderFact} flex items-start gap-3`}>
                  <span className={trackFactIcon} aria-hidden="true">
                    <Truck size={18} strokeWidth={1.7} />
                  </span>
                  <div className="min-w-0">
                  <p className={orderFactLabel}>{t("track.latest")}</p>
                  {summary.latestTrackingStatus ? (
                    <>
                      <p className={orderFactValue}>{shipmentStatusLabel(summary.latestTrackingStatus, t, collected)}</p>
                      {summary.latestTrackingEventTime ? (
                        <p className={orderFactNote}>
                          {formatOrderDate(summary.latestTrackingEventTime, { time: true, locale, timeZone })}
                        </p>
                      ) : null}
                    </>
                  ) : (
                    <p className={orderFactNote}>
                      {/* After handing over, the next word is the courier's, not the warehouse's (V28). */}
                      {(summary.customerState.progressStep ?? 0) >= 3 ? t("track.noCourierUpdates") : t("track.noUpdates")}
                    </p>
                  )}
                  </div>
                </div>
              ) : null}
            </div>
            {/* The exact times, for anyone who wants them: closed under the progress, not a second
                status card (owner, 2027-01-01). */}
            {orderEventsList.length > 0 ? (
              <details className="group border-t border-[var(--line)]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-6 py-3.5 text-label font-medium text-[var(--ink)] max-[599px]:px-5 [&::-webkit-details-marker]:hidden">
                  {t("track.timeline")}
                  <ChevronDown size={16} className="shrink-0 text-[var(--ink-2)] transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <ol className={`${orderEvents} px-6 pb-5 max-[599px]:px-5`}>
                  {[...orderEventsList].reverse().map((event, idx, list) => (
                    <li key={event.key} className={orderEvent}>
                      <div className={orderEventRail} aria-hidden="true">
                        <span className={orderEventDot} data-latest={idx === 0} />
                        {idx < list.length - 1 ? <span className={orderEventLine} /> : null}
                      </div>
                      <div className="min-w-0">
                        <p className={orderEventTitle}>{event.label}</p>
                        <p className={orderEventTime}>{formatOrderDate(event.occurredAt, { time: true, locale, timeZone })}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </details>
            ) : null}
          </>
        ) : (
          <p className={`${orderFactNote} mt-0!`}>{stoppedOrderMessage(summary.customerState, t)}</p>
        )}
      </TrackingCard>

      {children}

      {summary.shipments.length > 0 ? (
        <TrackingCard title={t("track.shipments", { count: summary.shipments.length })} flush>
          {summary.shipments.map((shipment) => {
            const events =
              eventsByShipment.get(shipment.shipmentId) ??
              (shipment.latestTrackingEvent ? [shipment.latestTrackingEvent] : []);
            const pickupPoint = shipment.deliveryMethod?.pickupPoint;
            const history = trackingHistory(events, t, Boolean(pickupPoint));
            const carrierLine = [
              shipment.shippingPartner?.displayName,
              // The delivery method in the page's language.
              shipment.deliveryMethod
                ? nameInLanguage(
                    shipment.deliveryMethod.displayNames,
                    locale,
                    shipment.deliveryMethod.displayName,
                  )
                : null,
              pickupPoint ? pickupPointLine(pickupPoint, t) : null,
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <article key={shipment.shipmentId} className={orderShipment}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className={orderLineName}>{shipmentStatusLabel(shipment.status, t, Boolean(pickupPoint))}</p>
                    {carrierLine ? <p className={orderLineMeta}>{carrierLine}</p> : null}
                    <ParcelWaitingLines deliveryMethod={shipment.deliveryMethod} className={orderLineMeta} />
                    {shipment.trackingNumber ? (
                      <p className={orderLineMeta}>
                        {t("track.trackingNumber")} <b className="font-semibold text-[var(--ink,#241f1b)]">{shipment.trackingNumber}</b>
                      </p>
                    ) : null}
                    {shipment.shipmentNumber ? (
                      <p className={orderLineMeta}>
                        {t("track.shipment")} <b className="font-semibold text-[var(--ink,#241f1b)]">{shipment.shipmentNumber}</b>
                      </p>
                    ) : null}
                    {shipment.estimatedDeliveryAt &&
                    !shipment.deliveredAt &&
                    shipmentStillComing(shipment.status) &&
                    summary.customerState.progressStep !== 4 ? (
                      <p className={orderLineMeta}>
                        {t("track.arrivingBy", { date: formatOrderDate(shipment.estimatedDeliveryAt, { long: true, locale, timeZone }) })}
                      </p>
                    ) : null}
                  </div>
                  {shipment.trackingUrl ? (
                    <a
                      href={shipment.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={orderShipmentCta}
                    >
                      {t("track.carrier")}
                    </a>
                  ) : null}
                </div>

                {shipment.items?.length ? (
                  <ul className={`${orderLineMeta} mt-3! flex list-none flex-col gap-0.5 p-0`}>
                    {shipment.items.map((item) => (
                      <li key={`${shipment.shipmentId}-${item.sku}`}>
                        {Number.parseInt(item.quantity, 10) || 1} × {titleWords(item.productName ?? item.sku)}
                      </li>
                    ))}
                  </ul>
                ) : null}

                {history.length ? (
                  <ol className={`${orderEvents} mt-4 border-t border-[var(--line)] pt-4`}>
                    {history.map((entry, idx, list) => (
                      <li key={entry.key} className={orderEvent}>
                        <div className={orderEventRail} aria-hidden="true">
                          <span className={orderEventDot} data-latest={idx === 0} />
                          {idx < list.length - 1 ? <span className={orderEventLine} /> : null}
                        </div>
                        <div className="min-w-0">
                          <p className={orderEventTitle}>
                            {entry.label}
                            {entry.detail ? <span> · {entry.detail}</span> : null}
                          </p>
                          <p className={orderEventTime}>
                            {[formatOrderDate(entry.occurredAt, { time: true, locale, timeZone }), entry.location]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : null}
              </article>
            );
          })}
        </TrackingCard>
      ) : null}

    </div>
  );
}
