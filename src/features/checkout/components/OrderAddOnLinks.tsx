"use client";

import { TextWithLinks } from "@/lib/i18n/TextWithLinks";
import type { OrderResponse } from "../types/checkout";

/**
 * Thank-you page offer (UAE-G1458): an order added to another after checkout is delivered with it, and its page names
 * the first order (the first order's page says nothing more: owner, 2026-12-29). The number stays as it is, left to right.
 */
export function OrderAddOnLinks({
  order,
  className,
  addedTo,
}: {
  order: OrderResponse;
  className?: string;
  /** The brand's "Added to order {order}" with its slot (`linkSlots(["order"])`). */
  addedTo: string;
}) {
  const number = (value: string | null, key: string) => (
    <bdi key={key} dir="ltr">
      {value}
    </bdi>
  );
  if (order.addOnOf?.orderNumber) {
    return (
      <p className={className} data-testid="order-add-on-of">
        <TextWithLinks
          text={addedTo}
          links={{ order: number(order.addOnOf.orderNumber, "order") }}
        />
      </p>
    );
  }
  return null;
}
