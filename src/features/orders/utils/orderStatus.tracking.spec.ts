import { describe, expect, it } from "vitest";
import {
  deliveryDateFact,
  shipmentStatusLabel,
  shipmentStillComing,
  trackingHistory,
  trackingStatusKey,
} from "./orderStatus";

function event(
  eventStatus: string,
  eventTime: string,
  extra: Partial<{ title: string | null; description: string | null; location: string | null }> = {},
) {
  return { eventStatus, eventTime, title: null, description: null, location: null, ...extra };
}

describe("tracking status wording", () => {
  it("maps shipment and carrier codes to shopper keys, never a raw code", () => {
    expect(trackingStatusKey("CREATE_QUEUED")).toBe("preparing");
    expect(trackingStatusKey("CREATED")).toBe("created");
    expect(trackingStatusKey("INFO_RECEIVED")).toBe("created");
    expect(trackingStatusKey("ARRIVED_AT_HUB")).toBe("inTransit");
    expect(trackingStatusKey("RTO_COMPLETED")).toBe("returned");
    expect(trackingStatusKey("READY_FOR_PICKUP")).toBe("readyToCollect");
    expect(shipmentStatusLabel("READY_FOR_PICKUP")).toBe("Ready to collect");
    expect(trackingStatusKey("SOMETHING_NEW")).toBe("update");
    expect(trackingStatusKey(null)).toBe("update");
    expect(shipmentStatusLabel("CREATE_QUEUED")).toBe("Preparing your shipment");
    expect(shipmentStatusLabel("CREATED")).toBe("Shipment created");
    expect(shipmentStatusLabel("SOMETHING_NEW")).toBe("Shipment update");
  });

  it("says a parcel at a pickup point was not collected: nobody attempted a delivery", () => {
    expect(trackingStatusKey("FAILED_DELIVERY")).toBe("failedAttempt");
    expect(trackingStatusKey("FAILED_DELIVERY", true)).toBe("notCollected");
    expect(trackingHistory([event("FAILED_DELIVERY", "2026-11-13T08:00:00.000Z")], undefined, true)[0].label).toBe("Not collected in time");
  });

  it("promises an arrival date only for a parcel that can still arrive", () => {
    expect(["CREATED", "IN_TRANSIT", "OUT_FOR_DELIVERY", "FAILED_ATTEMPT"].map(shipmentStillComing)).toEqual([true, true, true, true]);
    expect(["READY_FOR_PICKUP", "DELIVERED", "RTO_IN_TRANSIT", "RTO_COMPLETED", "CANCELLED", "LOST"].some((status) => shipmentStillComing(status))).toBe(false);
  });
});

describe("trackingHistory", () => {
  it("lists newest first by timestamp, whatever order the API sends", () => {
    const history = trackingHistory([
      event("DELIVERED", "2026-11-13T08:00:00.000Z"),
      event("INFO_RECEIVED", "2026-11-13T07:59:00.000Z"),
      event("OUT_FOR_DELIVERY", "2026-11-13T07:59:30.000Z"),
    ]);
    expect(history.map((entry) => entry.status)).toEqual(["delivered", "outForDelivery", "created"]);
    expect(history[0].label).toBe("Delivered");
  });

  it("hides simulation, synthetic and code-only notes", () => {
    const history = trackingHistory([
      event("IN_TRANSIT", "2026-11-13T08:00:00Z", { title: "LOCAL_SIMULATION", description: "LOCAL_SIMULATION" }),
      event("INFO_RECEIVED", "2026-11-13T07:00:00Z", {
        title: "Smoke partner accepted (synthetic)",
        description: "Dev-only smoke shipping — no webhook. Dummy tracking assigned immediately.",
      }),
      event("DELIVERED", "2026-11-13T09:00:00Z", { title: "DELIVERED: 100" }),
      event("READY_FOR_PICKUP", "2026-11-13T08:30:00Z", { title: "READY_FOR_PICKUP: Deposited:200" }),
    ]);
    expect(history.map((entry) => entry.detail)).toEqual([null, null, null, null]);
  });

  it("never shows the reason staff typed when entering tracking in the admin", () => {
    const [entry] = trackingHistory([
      event("INFO_RECEIVED", "2026-11-13T08:00:00Z", {
        title: "Ops-entered tracking",
        description: "Customer called, courier booked by phone",
        location: "Aramex",
      }),
    ]);
    expect(entry.detail).toBeNull();
    expect(entry.location).toBe("Aramex");
  });

  it("keeps a carrier's own note", () => {
    const [entry] = trackingHistory([
      event("FAILED_DELIVERY", "2026-11-13T08:00:00Z", { title: "FAILED_DELIVERY: Customer not available" }),
    ]);
    expect(entry.label).toBe("Delivery attempt failed");
    expect(entry.detail).toBe("Customer not available");
  });

  it("drops repeats of the same status and note", () => {
    const history = trackingHistory([
      event("IN_TRANSIT", "2026-11-13T08:00:00Z"),
      event("IN_TRANSIT", "2026-11-13T09:00:00Z"),
    ]);
    expect(history).toHaveLength(1);
    expect(history[0].occurredAt).toBe("2026-11-13T08:00:00Z");
  });
});

describe("delivery date", () => {
  const at = (progressStep: 0 | 1 | 2 | 3 | 4 | null, active: boolean) => ({ progressStep, active });
  it("shows the delivery date once delivered, never the estimate", () => {
    expect(
      deliveryDateFact({ customerState: at(4, false), deliveredAt: "2026-11-13T08:00:00Z", estimatedDeliveryAt: "2026-11-15T00:00:00Z" }),
    ).toEqual({ kind: "delivered", at: "2026-11-13T08:00:00Z" });
    expect(deliveryDateFact({ customerState: at(4, false), deliveredAt: null, estimatedDeliveryAt: "2026-11-15T00:00:00Z" })).toBeNull();
    expect(deliveryDateFact({ customerState: at(3, true), deliveredAt: null, estimatedDeliveryAt: "2026-11-15T00:00:00Z" })).toEqual({
      kind: "estimate",
      at: "2026-11-15T00:00:00Z",
    });
  });

  // Verification V6: a parcel's date never makes an order "Delivered on".
  it("gives no date to an order that is not at the Delivered step, and no estimate to a closed one", () => {
    expect(deliveryDateFact({ customerState: at(3, true), deliveredAt: "2026-11-13T08:00:00Z", estimatedDeliveryAt: null })).toBeNull();
    expect(deliveryDateFact({ customerState: at(null, false), deliveredAt: "2025-12-01T00:00:00Z", estimatedDeliveryAt: null })).toBeNull();
    expect(deliveryDateFact({ customerState: at(3, false), deliveredAt: null, estimatedDeliveryAt: "2024-01-01T00:00:00Z" })).toBeNull();
    // Waiting at the pickup point: the last day to collect it, the parcel that goes back first.
    const shipments = ["2026-11-16T10:00:00Z", null, "2026-11-15T10:00:00Z"].map((collectBy) => ({ deliveryMethod: { collectBy } }));
    expect(deliveryDateFact({ customerState: at(3, true), deliveredAt: null, estimatedDeliveryAt: null, shipments })).toEqual({
      kind: "collectBy",
      at: "2026-11-15T10:00:00Z",
    });
  });
});
