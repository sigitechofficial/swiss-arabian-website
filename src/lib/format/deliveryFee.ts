import type { Translator } from "@/lib/i18n/messages";
import { formatMoney, parseMoney } from "./money";

/** The lowest and highest fee of a delivery method priced by weight (backend `feeByWeight`). */
export type DeliveryFeeRange = { lowest: string; highest: string };

type Fee = { fee: string | null | undefined; feeByWeight?: DeliveryFeeRange | null };

/** The range as sent; null when the method has one price (or an older backend sends none). */
export function parseFeeRange(raw: unknown): DeliveryFeeRange | null {
  const { lowest, highest } = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return typeof lowest === "string" && typeof highest === "string" && parseMoney(lowest) != null && parseMoney(highest) != null
    ? { lowest, highest }
    : null;
}

/** The most the method can charge; null when its fee is not known. */
export function highestDeliveryFee({ fee, feeByWeight }: Fee): number | null {
  return parseMoney(feeByWeight ? feeByWeight.highest : fee);
}

/**
 * What delivery costs before a bag is known: "AED 15", or "AED 15 to AED 50 by weight" when the
 * market prices it by weight. The bag and the checkout give the exact amount. Null when free or not known.
 */
export function deliveryFeeText(
  method: Fee,
  currency: string | null | undefined,
  t: Translator,
  options: Parameters<typeof formatMoney>[2] = { trimWholeAmounts: true },
): string | null {
  const highest = highestDeliveryFee(method);
  if (highest == null || highest <= 0) return null;
  const money = (amount: number) => formatMoney(amount, currency, options);
  const lowest = method.feeByWeight ? parseMoney(method.feeByWeight.lowest) : null;
  return lowest != null && lowest < highest
    ? t("delivery.feeByWeight", { lowest: money(lowest), highest: money(highest) })
    : money(highest);
}
