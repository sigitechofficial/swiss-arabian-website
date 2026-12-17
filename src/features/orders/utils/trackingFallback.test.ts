import { describe, expect, it } from "vitest";
import type { CustomerOrderDetailResponse } from "@/features/account/api/customerOrders.service";
import { trackingSummaryFromDetail } from "./trackingFallback";

/** The tracking summary built from the account order page (verification V6, V12). */
function detail(
  progressStep: 0 | 1 | 2 | 3 | 4 | null,
  shipments: Array<{ status: string; deliveredAt: string | null }>,
  orderDeliveredAt: string | null = null,
) {
  return {
    cancellationWindow: null,
    order: {
      orderId: "o-1",
      orderNumber: "SA-1",
      status: "IN_TRANSIT",
      paymentStatus: "PAID",
      fulfillmentStatus: "FULFILLED",
      customerState: { progressStep, stopped: null, active: progressStep !== 4, payable: false, primaryAction: "VIEW" },
      deliveredAt: orderDeliveredAt,
      createdAt: "2026-12-01T00:00:00Z",
      currency: "AED",
      totals: { total: "100.00" },
      lines: [],
      customer: { isGuest: false },
      selectedDeliveryMethod: null,
      timeline: [],
      shipments: shipments.map((s, i) => ({
        shipmentId: `s-${i}`,
        status: s.status,
        trackingNumber: null,
        trackingUrl: null,
        deliveredAt: s.deliveredAt,
        events: [],
      })),
    },
  } as unknown as CustomerOrderDetailResponse;
}

describe("trackingSummaryFromDetail delivery date", () => {
  it("gives no delivery date to a partly delivered order", () => {
    const summary = trackingSummaryFromDetail(
      detail(3, [
        { status: "DELIVERED", deliveredAt: "2026-12-05T10:00:00Z" },
        { status: "IN_TRANSIT", deliveredAt: null },
      ]),
    );
    expect(summary.deliveredAt).toBeNull();
  });

  // Second verification pass J8: the order's own delivery fact from the server, never a shipment date.
  it("gives a delivered order the server's delivery date, not one worked out from its parcels", () => {
    const summary = trackingSummaryFromDetail(
      detail(
        4,
        [
          { status: "DELIVERED", deliveredAt: "2026-12-05T10:00:00Z" },
          { status: "DELIVERED", deliveredAt: "2026-12-07T10:00:00Z" },
          { status: "CANCELLED", deliveredAt: "2026-12-09T10:00:00Z" },
        ],
        "2026-12-06T08:00:00Z",
      ),
    );
    expect(summary.deliveredAt).toBe("2026-12-06T08:00:00Z");
  });
});
