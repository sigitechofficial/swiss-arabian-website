import { cleanup, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { OrderTrackingSummary, OrderTrackingTimeline } from "../api/orderTracking.service";
import { OrderTrackingPanel } from "./OrderTrackingPanel";
import { MarketTimeZoneProvider } from "@/lib/storefront/MarketTimeZoneProvider";

const delivered: OrderTrackingSummary = {
  orderId: "o-1",
  orderNumber: "SA-1",
  displayNumber: null,
  replacementFor: null,
  paymentStatus: "PAID",
  stopRequest: { canAsk: false, askedAt: null },
  refunds: [],
  customerState: { progressStep: 4, stopped: null, active: false, payable: false, primaryAction: "VIEW", note: null },
  bankTransfer: null,
  createdAt: "2026-11-13T07:50:00Z",
  currency: "AED",
  total: "114",
  itemCount: 1,
  isGuestOrder: true,
  shipments: [
    {
      shipmentId: "s-1",
      shipmentNumber: "SHP-1",
      status: "CREATE_QUEUED",
      deliveryMethod: { methodCode: "std", displayName: "Standard", displayNames: {}, methodType: null, estimatedMinDays: 1, estimatedMaxDays: 3, pickupPoint: null, collectBy: null, pickupPointChanged: false },
      shippingPartner: { partnerCode: "demo", displayName: "Demo Courier" },
      trackingNumber: null,
      trackingUrl: null,
      shippedAt: null,
      estimatedDeliveryAt: "2026-11-16T00:00:00Z",
      deliveredAt: null,
      itemCount: 1,
      items: [{ sku: "OUD-1", productName: "Oud", quantity: "2" }],
      latestTrackingEvent: null,
    },
  ],
  latestTrackingStatus: "DELIVERED",
  latestTrackingEventTime: "2026-11-13T08:00:00Z",
  estimatedDeliveryAt: "2026-11-16T00:00:00Z",
  deliveredAt: null,
  cancellationWindow: null,
  timeline: [],
};

const timeline = {
  shipments: [
    {
      shipmentId: "s-1",
      events: [
        { eventStatus: "DELIVERED", eventTime: "2026-11-13T08:00:00Z", title: "LOCAL_SIMULATION", description: "LOCAL_SIMULATION", location: null },
        { eventStatus: "INFO_RECEIVED", eventTime: "2026-11-13T07:55:00Z", title: null, description: null, location: null },
      ],
    },
  ],
} as unknown as OrderTrackingTimeline;

describe("OrderTrackingPanel (Swiss Arabian)", () => {
  it("never shows an estimate for a delivered order, nor raw codes", () => {
    // The page's market clock, as the root layout sets it (the UAE market's saved time zone).
    const { container } = render(
      <MarketTimeZoneProvider timeZone="Asia/Dubai">
        <OrderTrackingPanel summary={delivered} timeline={timeline} />
      </MarketTimeZoneProvider>,
    );
    const text = container.textContent ?? "";
    expect(text).not.toContain("Estimated delivery");
    expect(text).not.toContain("Arriving by");
    expect(text).not.toMatch(/LOCAL_SIMULATION|Create Queued/);
    expect(text).toContain("Preparing your shipment");
    // Newest first, in Dubai time.
    expect(text.indexOf("12:00")).toBeLessThan(text.indexOf("11:55"));
  });

  it("says nothing about courier updates under a delivered order the courier sent nothing about (J-UX1)", () => {
    const deliveredQuietly = {
      ...delivered,
      latestTrackingStatus: null,
      latestTrackingEventTime: null,
      deliveredAt: "2026-12-15T06:00:00Z",
      customerState: { progressStep: 4, stopped: null, active: false, payable: false, primaryAction: "VIEW", note: null },
    } as typeof delivered;
    const { container } = render(<OrderTrackingPanel summary={deliveredQuietly} timeline={null} />);
    const text = container.textContent ?? "";
    expect(text).toContain("Delivered on");
    expect(text).not.toContain("Latest update");
    expect(text).not.toContain("No update from the courier yet");

    // Still on its way, the line stays: the next word is the courier's.
    cleanup();
    const shippedQuietly = {
      ...deliveredQuietly,
      deliveredAt: null,
      customerState: { progressStep: 3, stopped: null, active: true, payable: false, primaryAction: "TRACK", note: null },
    } as typeof delivered;
    const { container: shipped } = render(<OrderTrackingPanel summary={shippedQuietly} timeline={null} />);
    expect(shipped.textContent).toContain("No update from the courier yet");
  });

  it("follows the server's tracker, not a status table of its own (UAE-G460)", () => {
    // A partly shipped order is on its way: the server says step 3. The old table had no
    // PARTIALLY_SHIPPED and showed it as stopped.
    const { container } = render(
      <OrderTrackingPanel
        summary={{
          ...delivered,
          customerState: { progressStep: 3, stopped: null, active: true, payable: false, primaryAction: "TRACK", note: null },
        }}
        timeline={null}
      />,
    );
    expect(container.querySelector('[aria-current="step"]')?.textContent).toMatch(/Shipped/);
  });

  it("shows Preparing as the current step for an order at Preparing, with Shipped still ahead", () => {
    const { container } = render(
      <OrderTrackingPanel
        summary={{
          ...delivered,
          customerState: { progressStep: 2, stopped: null, active: true, payable: false, primaryAction: "TRACK", note: null },
        }}
        timeline={null}
      />,
    );
    const current = container.querySelectorAll('[aria-current="step"]');
    expect(current).toHaveLength(1);
    expect(current[0]?.textContent).toMatch(/Preparing/);
    const states = [...container.querySelectorAll("[data-state]")]
      .filter((el) => el.tagName === "SPAN" && el.textContent && !/^\d$/.test(el.textContent))
      .map((el) => el.getAttribute("data-state"));
    expect(states).toEqual(["done", "done", "current", "upcoming", "upcoming"]);
  });

  it("says until when a parcel waits, in the market's clock, and that the courier used another point (UAE-G1612)", () => {
    const waiting = (collectBy: string | null, pickupPointChanged: boolean) => ({
      ...delivered,
      customerState: { ...delivered.customerState, progressStep: 3 as const, active: true },
      shipments: delivered.shipments.map((row) => ({
        ...row,
        status: "READY_FOR_PICKUP",
        estimatedDeliveryAt: null,
        deliveryMethod: { ...row.deliveryMethod, collectBy, pickupPointChanged },
      })),
    });
    const { container } = render(
      <MarketTimeZoneProvider timeZone="Asia/Dubai">
        <OrderTrackingPanel summary={waiting("2027-01-03T10:00:00Z", true)} timeline={null} />
      </MarketTimeZoneProvider>,
    );
    expect(container.textContent).toMatch(/Collect it by 3 January 2027.* 0?2:00/);
    expect(container.textContent).toContain("different point");
    cleanup();
    const { container: plain } = render(<OrderTrackingPanel summary={waiting(null, false)} timeline={null} />);
    expect(plain.textContent).not.toMatch(/Collect it by|different point/);
  });

  it("uses calm wording for an order under review", () => {
    const { container } = render(
      <OrderTrackingPanel summary={{ ...delivered, customerState: { progressStep: null, stopped: "REVIEW", active: false, payable: false, primaryAction: "VIEW", note: null }, shipments: [] }} timeline={null} />,
    );
    expect(container.textContent).toContain("We’re checking a detail on your order. We’ll update you soon.");
  });

  it("says what a shipped order without a date is waiting for, never \"once your order ships\" (V28)", () => {
    const shipped = (active: boolean) =>
      render(
        <OrderTrackingPanel
          summary={{
            ...delivered,
            customerState: { progressStep: 3, stopped: null, active, payable: false, primaryAction: active ? "TRACK" : "VIEW", note: null },
            shipments: delivered.shipments.map((row) => ({ ...row, estimatedDeliveryAt: null })),
            estimatedDeliveryAt: null,
            latestTrackingStatus: null,
            latestTrackingEventTime: null,
          }}
        />,
      ).container.textContent ?? "";

    const moving = shipped(true);
    expect(moving).toContain("Estimated delivery");
    expect(moving).toContain("The courier hasn’t shared a delivery date yet.");
    expect(moving).toContain("No update from the courier yet.");
    expect(moving).not.toContain("once your order ships");
    expect(moving).not.toContain("leaves our warehouse");

    const closed = shipped(false);
    expect(closed).not.toContain("Estimated delivery");
    expect(closed).toContain("The courier didn’t confirm delivery.");
  });
});
