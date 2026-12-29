"use client";

import { TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { intlLocale } from "@/lib/i18n/locales";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import type { OrderResponse } from "../types/checkout";

/**
 * Thank-you page offer (UAE-G1458): an order added to another after checkout is delivered with it. Its page names the
 * first order; the first order's page names those added to it. Order numbers stay as they are, left to right.
 */
export function OrderAddOnLinks({
  order,
  className,
  addedTo,
  hasAddOns,
}: {
  order: OrderResponse;
  className?: string;
  /** The brand's "Added to order {order}" with its slot (`linkSlots(["order"])`). */
  addedTo: string;
  /** The brand's "Added to this order later: {orders}" with its slot (`linkSlots(["orders"])`). */
  hasAddOns: string;
}) {
  const locale = useShopLocale();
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
  const added = (order.addOns ?? []).filter((linked) => linked.orderNumber);
  if (!added.length) return null;
  return (
    <p className={className} data-testid="order-add-ons">
      <TextWithLinks
        text={hasAddOns}
        links={{
          // The numbers joined the language's way ("A, B and C"; "A وB").
          orders: (
            <>
              {new Intl.ListFormat(intlLocale(locale), { type: "conjunction" })
                .formatToParts(added.map((_, index) => String(index)))
                .map((part, index) =>
                  part.type === "element"
                    ? number(added[Number(part.value)]?.orderNumber ?? null, `n${index}`)
                    : <span key={`s${index}`}>{part.value}</span>,
                )}
            </>
          ),
        }}
      />
    </p>
  );
}
