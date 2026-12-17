import { englishTranslator, type Translator } from "@/lib/i18n/messages";
import {
  appliedPromotionView,
  isFixedAmountBxgy,
  isFreeShippingBenefit,
  isGiftApplied,
  visibleApplied,
  type PromotionApplied,
  type PromotionSnapshotV1,
} from "../types/promotions";
import { shopperLabel } from "./shopperLabel";

function selectedTierPercent(item: PromotionApplied): string | null {
  const selected = item.metadata?.selectedTier;
  if (!selected || typeof selected !== "object") return null;
  const raw = (selected as { percentage?: unknown }).percentage;
  if (raw == null || String(raw).trim() === "") return null;
  return String(raw)
    .trim()
    .replace(/(\.\d*?)0+$/, "$1")
    .replace(/\.$/, "");
}

/**
 * One applied offer as a bag / checkout row, for every brand:
 * - `applied`: shows "Applied · amount" (part of delivery, a fixed-amount buy-X-get-Y),
 * - `saving`: shows "−amount", with the tier's percent when one was chosen,
 * - `status`: no amount (e.g. free delivery): the server's status, else "Applied".
 */
export type AppliedOfferRow = {
  key: string;
  /** The offer's campaign code, when the server gave one. */
  code: string | null;
  label: string;
  kind: "applied" | "saving" | "status";
  amount: number;
  tierPercent: string | null;
  status: string | null;
  /** A delivery offer: what it takes off is the delivery discount, not part of the goods' discount. */
  delivery: boolean;
  /** A free gift: nothing is taken off the total; its value is struck out beside "Free". */
  gift?: boolean;
};

/** The applied offers to list (coupons have their own line; checkout lists gifts as lines). */
export function appliedOfferRows(
  data: PromotionSnapshotV1 | null | undefined,
  {
    hideGifts = false,
    t = englishTranslator,
    locale,
  }: {
    hideGifts?: boolean;
    t?: Translator;
    /** The page's language: each offer is named in it (QA-97). */
    locale?: string | null;
  } = {},
): AppliedOfferRow[] {
  return visibleApplied(data)
    .filter((item) => item.kind !== "COUPON" && !(hideGifts && isGiftApplied(item)))
    .map((item, index) => {
      const view = appliedPromotionView(item, data, t);
      const label = shopperLabel(item, locale) || view.label;
      // A gift with purchase the quote lists (gap 80): named, with no amount, since its price
      // is not taken off the total.
      if (isGiftApplied(item)) {
        return {
          key: `${item.kind}-${item.code ?? "gift"}-${index}`,
          code: item.code?.trim() || null,
          label,
          kind: "status" as const,
          amount: 0,
          tierPercent: null,
          status: t("checkout.confirmation.freeGift"),
          delivery: false,
          gift: true,
        };
      }
      const quoted = view.amount != null && view.amount > 0;
      const partialShipping = item.level === "SHIPPING" && !isFreeShippingBenefit(item) && quoted;
      const fixedBxgy = isFixedAmountBxgy(item) && quoted;
      return {
        key: `${item.kind}-${item.code ?? "row"}-${index}`,
        code: item.code?.trim() || null,
        label,
        kind: partialShipping || fixedBxgy ? "applied" : quoted ? "saving" : "status",
        amount: view.amount ?? 0,
        tierPercent: selectedTierPercent(item),
        status: view.status ?? null,
        delivery: item.level === "SHIPPING",
      };
    });
}

/**
 * What the offer rows save on the goods together (the "−amount" rows). When it equals the bag's
 * discount, the rows already show it and the totals need no second "Discount" row (QA-82). A
 * delivery offer's saving is the delivery discount, never part of the goods' discount: counting it
 * made the rows look short of the discount and brought the second "Discount" row back once
 * free-delivery offers applied in the bag (D109).
 */
/**
 * What the listed delivery offers take off delivery (D137): when it equals the summary's delivery
 * discount, the offer rows already show it and the totals need no "Delivery discount" row.
 */
export function listedDeliveryOfferSaving(data: PromotionSnapshotV1 | null | undefined): number {
  return appliedOfferRows(data, { hideGifts: true })
    .filter((row) => row.kind === "saving" && row.delivery)
    .reduce((sum, row) => sum + row.amount, 0);
}

export function listedOfferSaving(data: PromotionSnapshotV1 | null | undefined): number {
  return appliedOfferRows(data, { hideGifts: true })
    .filter((row) => row.kind === "saving" && !row.delivery)
    .reduce((sum, row) => sum + row.amount, 0);
}
