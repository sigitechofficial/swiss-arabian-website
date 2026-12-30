"use client";

import { useSapilCopy } from "../../i18n/SapilCopy";
import { cx } from "../../ui/shared";
import type { DeliveryPerk } from "./deliveryPerks";
import { deliveryDaysText } from "@/lib/format/deliveryDays";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";

export function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M5 8h14l-1.2 12.2H6.2Z" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </svg>
  );
}
function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4.5l3 2" />
    </svg>
  );
}

/**
 * The delivery notes (free delivery over, delivery days, pay on delivery) as
 * tiles: three across on the product page, stacked in the quick view.
 */
function ReturnIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 10h11a4 4 0 0 1 0 8H10" />
      <path d="M8.5 6.5 5 10l3.5 3.5" />
    </svg>
  );
}

export function DeliveryPerksList({
  perks,
  money,
  stacked = false,
  className,
  v2 = false,
}: {
  perks: DeliveryPerk[];
  money: (n: number) => string;
  /** one per row at every width (narrow columns such as the quick view) */
  stacked?: boolean;
  className?: string;
  /** Sapil v2 (Design 2) product page: thin ruled rows in the v2 pattern (v2Shop.css `.v2-perks`). */
  v2?: boolean;
}) {
  const t = useSapilCopy();
  // Shared wording (the day range) and the page language: `lib/format/deliveryDays` (B13-4).
  const shared = useShopCopy();
  const locale = useShopLocale();
  if (!perks.length) return null;
  return (
    <ul
      className={v2 ? cx("v2-perks", className) : cx(
        "list-none grid gap-[10px] p-0",
        stacked ? "grid-cols-1" : "grid-cols-[repeat(auto-fit,minmax(160px,1fr))] max-900:grid-cols-1",
        className,
      )}
    >
      {perks.map((perk) => (
        <li
          key={perk.kind}
          className={v2 ? undefined : "flex items-center gap-[10px] bg-sapil-white rounded-[16px] p-[14px] text-[14px] leading-[1.3] text-sapil-ink-2 [&_svg]:w-[22px] [&_svg]:h-[22px] [&_svg]:flex-none [&_svg]:text-sapil-ok"}
        >
          {perk.kind === "free" ? <TruckIcon /> : perk.kind === "days" ? <ClockIcon /> : <ReturnIcon />}
          <span>
            {perk.kind === "free"
              ? t("product.perkFreeDeliveryFrom", { price: money(perk.threshold) })
              : perk.kind === "days"
                ? t("product.perkDeliveryDays", { days: deliveryDaysText({ min: perk.min, max: perk.max }, locale, shared) ?? "" })
                : perk.kind === "noReturns"
                  ? shared("pdp.returns.notReturnable")
                  : t(perk.free ? "product.perkReturnsFree" : "product.perkReturnsWithin", { days: perk.days })}
          </span>
        </li>
      ))}
    </ul>
  );
}
