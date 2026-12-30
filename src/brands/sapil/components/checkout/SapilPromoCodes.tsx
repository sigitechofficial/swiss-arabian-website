"use client";

import type { useCouponForm } from "@/features/promotions/hooks/useCouponForm";
import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { buttonClass } from "../../ui/Button";
import { cx } from "../../ui/shared";

/** The promo codes on the bag, above the field that adds one more: each with its saving and its own Remove. */
export function SapilPromoCodes({
  coupon,
}: {
  coupon: Pick<ReturnType<typeof useCouponForm>, "codes" | "currency" | "removing" | "busy" | "onRemove">;
}) {
  const t = useSapilCopy();
  const shop = useShopCopy();
  if (coupon.codes.length === 0) return null;
  return (
    <ul className="m-0 mt-[18px] grid list-none gap-[10px] p-0" aria-label={shop("promotions.coupon.listLabel")}>
      {coupon.codes.map((row) => {
        const amount = row.amount == null ? row.status : formatMoney(row.amount, coupon.currency);
        const removing = coupon.removing === row.code;
        return (
          <li key={row.code} className="flex items-start justify-between gap-[12px] text-[13px] leading-[1.4]">
            <span className="min-w-0 flex-1 text-sapil-ink-2">
              <bdi className="block font-[500] text-sapil-ink [overflow-wrap:anywhere]">{row.code}</bdi>
              {row.label === row.code ? null : <bdi className="block [overflow-wrap:anywhere]">{row.label}</bdi>}
              {row.note ? <span className="block text-[12px] opacity-80">{row.note}</span> : null}
            </span>
            <span className="flex max-w-[55%] shrink-0 flex-col items-end">
              <span className="font-[500] text-sapil-ok tabular-nums">
                {row.amount == null
                  ? amount
                  : row.fixedBxgy
                    ? shop("promotions.applied.amount", {
                        amount: amount ?? "",
                      })
                    : `−${amount}`}
              </span>
              <button
                type="button"
                className={cx(buttonClass("link"), "!text-[13px]")}
                onClick={() => void coupon.onRemove(row.code)}
                disabled={coupon.busy}
                aria-busy={removing || undefined}
                aria-label={shop("promotions.coupon.removeCode", {
                  code: row.code,
                })}
              >
                {removing ? t("checkout.promoRemoving") : t("checkout.promoRemove")}
              </button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
