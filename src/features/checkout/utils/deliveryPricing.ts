import type { CheckoutSessionResponse, DeliveryMethodOption } from "../types/checkout";

/**
 * BUG-009 (QA 2026-12-12): the delivery method list is read once per session, so its prices stayed
 * at the old fee after the bag crossed the free-delivery threshold (or lost it after a coupon),
 * while the order summary already said Free.
 *
 * What the delivery prices depend on, read from the session: the bag's subtotal and discount, the
 * offers' delivery discount, and which items it holds (delivery can be priced by their weight).
 * Not the shipping total itself, which moves whenever a method is chosen. When this changes on the
 * same session, the delivery list is read again.
 */
export function deliveryPricingKey(session: CheckoutSessionResponse | null | undefined): string | null {
  if (!session) return null;
  const totals = session.totalsEstimate;
  const snapshot = session.promotionSnapshot ?? session.promotions ?? null;
  const items = (session.items ?? []).map((item) => `${item.variantId ?? item.sku ?? ""}x${item.quantity ?? ""}`).sort();
  return [totals?.subtotal ?? "", totals?.discount ?? "", snapshot?.totals?.shippingDiscount ?? "", items.join(",")].join("|");
}

/**
 * The chosen method shows the fee the session has priced it at (the server's own figure, the one
 * the summary uses), not the one the list was read with. Other methods keep the list's fee.
 */
export function withSelectedDeliveryFee(
  methods: DeliveryMethodOption[],
  selected: CheckoutSessionResponse["selectedDeliveryMethod"] | null | undefined,
): DeliveryMethodOption[] {
  const fee = selected?.estimatedFee;
  if (!selected || fee == null || fee.trim() === "" || !Number.isFinite(Number(fee))) return methods;
  let changed = false;
  const next = methods.map((method) => {
    const same = selected.zoneDeliveryMethodId
      ? method.zoneDeliveryMethodId === selected.zoneDeliveryMethodId
      : selected.deliveryMethodId != null && method.deliveryMethodId === selected.deliveryMethodId;
    if (!same || method.estimatedFee === fee) return method;
    changed = true;
    return { ...method, estimatedFee: fee };
  });
  return changed ? next : methods;
}
