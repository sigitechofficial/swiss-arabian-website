import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { formatOrderDate } from "@/features/orders/utils/orderStatus";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/** For a parcel at a pickup point: the courier put it somewhere else than chosen, and until when it waits. */
export function ParcelWaitingLines({
  deliveryMethod,
  className,
}: {
  /** Absent: an older server. */
  deliveryMethod?: { collectBy?: string | null; pickupPointChanged?: boolean } | null;
  className: string;
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  return (
    <>
      {deliveryMethod?.pickupPointChanged ? <span className={`${className} block`}>{t("track.pickupPointChanged")}</span> : null}
      {deliveryMethod?.collectBy ? (
        <span className={`${className} block`}>
          {t("track.collectBy", { date: formatOrderDate(deliveryMethod.collectBy, { time: true, long: true, locale, timeZone }) })}
        </span>
      ) : null}
    </>
  );
}
