import { englishTranslator, type Translator } from "@/lib/i18n/messages";
import {
  appliedCouponCodes,
  appliedCoupons,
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
  /** Why the offer takes off less than it says: the offers together reached their joint maximum. */
  note?: string | null;
};

/** The server's sentence, in the shopper's language, when a joint maximum made this offer smaller. */
export function jointMaximumNote(
  data: PromotionSnapshotV1 | null | undefined,
  code: string | null | undefined,
): string | null {
  const want = code?.trim().toUpperCase();
  if (!want) return null;
  const row = (data?.rejected ?? []).find(
    (item) => item.reason === "COMBINED_DISCOUNT_CAP" && item.code?.trim().toUpperCase() === want,
  );
  return row?.message?.trim() || null;
}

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
        note: jointMaximumNote(data, item.code),
      };
    });
}

/**
 * What the codes' own lines in the summary show as saved ("WELCOME10 −⃃10"), on the goods or on
 * delivery. Added to the listed offers, the totals need no "Discount" row with the same money again.
 */
export function listedCouponSaving(
  data: PromotionSnapshotV1 | null | undefined,
  part: "goods" | "delivery" = "goods",
): number {
  return appliedCoupons(data)
    .filter((row) => onDelivery(row) === (part === "delivery"))
    .reduce((sum, row) => sum + (appliedPromotionView(row, data).amount ?? 0), 0);
}

const onDelivery = (row: PromotionApplied) => row.level === "SHIPPING" || isFreeShippingBenefit(row);

/** The codes behind the "Discount" row ("SAVE10, SAVE5"): a free-delivery code took nothing off the goods. */
export function goodsCodes(data: PromotionSnapshotV1 | null | undefined): string | null {
  const codes = appliedCoupons(data).filter((row) => !onDelivery(row)).map((row) => row.code!.trim());
  return [...new Set(codes)].join(", ") || null;
}

/** One code on the bag, as its own line: its name, what it takes off (or "Free shipping"), and why it takes less. */
export type AppliedCode = {
  code: string;
  label: string;
  /** Null: no money figure, see `status`. */
  amount: number | null;
  status: string | null;
  /** "Applied · AED 10" rather than "−AED 10" for a fixed-amount buy-X-get-Y. */
  fixedBxgy: boolean;
  /** Why the code takes off less than it says (a joint maximum), or null. */
  note: string | null;
};

export function appliedCodes(
  data: PromotionSnapshotV1 | null | undefined,
  t: Translator = englishTranslator,
): AppliedCode[] {
  return appliedCouponCodes(data).map((code) => {
    const rows = appliedCoupons(data).filter((row) => row.code!.trim() === code);
    const views = rows.map((row) => appliedPromotionView(row, data, t));
    const amount = views.reduce((sum, view) => sum + (view.amount ?? 0), 0);
    return {
      code,
      label: views[0].label,
      amount: amount > 0 ? amount : null,
      status: amount > 0 ? null : (views.find((view) => view.status)?.status ?? null),
      fixedBxgy: rows.some(isFixedAmountBxgy),
      note: jointMaximumNote(data, code),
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
