"use client";

import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { formatOrderDate } from "@/features/orders/utils/orderStatus";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";

import type { SubscriptionTestClock } from "../types/subscription.types";

/**
 * QA test clocks (never in production: the backend sends a clock only when the feature is on).
 * Testers see at once that the dates on the page follow a test clock, not real time.
 */
export function SubscriptionTestClockBanner({ testClock }: { testClock?: SubscriptionTestClock | null }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  if (!testClock) return null;
  const date = formatOrderDate(testClock.at, { long: true, time: true, timeZone, locale }) || testClock.at;
  return (
    <p
      role="status"
      data-testid="subscription-test-clock-banner"
      className="m-0 rounded-xl border border-dashed border-[#B26B00] bg-[#FFF4E0] px-4 py-2 text-sm font-semibold text-[#6B3F00]"
    >
      {t("subs.testClock.banner", { name: testClock.name, date })}
    </p>
  );
}
