"use client";

import { useQuery } from "@tanstack/react-query";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { formatMoney } from "@/lib/format/money";
import { catalogKeys, fetchScentGroup } from "../../api/catalog.service";
import { hasProductPrice } from "../../utils/productPrice";
import { bottleLabels } from "../../utils/scentGroup";

/** Most bottles shown; the group holds at most twelve. */
const MAX_BOTTLES = 8;

const bottleLink =
  "flex min-w-[7.5rem] flex-col gap-[0.125rem] rounded-[0.625rem] border border-[var(--line,#d9ccb4)] bg-white px-[0.875rem] py-[0.5rem] text-[0.8125rem] leading-[1.3] text-[#2a201a] no-underline [overflow-wrap:anywhere] hover:border-copper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper";
const bottleCurrent = "border-[#2a201a] shadow-[inset_0_0_0_1px_#2a201a]";

/**
 * The same fragrance in its other bottles and sizes (UAE-G168), as the brand
 * linked them, the main (largest) bottle first. Each bottle is its own product:
 * choosing one opens its page. Hidden when the product is on its own here or
 * the bottles cannot be told apart.
 */
export function PdpOtherBottles({
  productId,
  zoneCode,
}: {
  productId: string;
  zoneCode: string;
}) {
  const t = useShopCopy();
  const { data } = useQuery({
    queryKey: catalogKeys.scentGroup(productId, zoneCode),
    queryFn: () => fetchScentGroup(productId, zoneCode),
    enabled: Boolean(productId && zoneCode),
    retry: false,
    staleTime: 60_000,
  });
  const bottles = (data ?? []).slice(0, MAX_BOTTLES);
  if (bottles.length < 2 || !bottles.some((b) => b.id === productId))
    return null;
  const labels = bottleLabels(bottles);
  if (!labels) return null;

  return (
    <nav aria-labelledby="pdp-other-bottles" className="flex flex-col gap-2">
      <p
        id="pdp-other-bottles"
        className="m-0 text-[0.8125rem] font-semibold text-[#2a201a]"
      >
        {t("pdp.otherBottles.title")}
      </p>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0" role="list">
        {bottles.map((bottle, i) => {
          const current = bottle.id === productId;
          const soldOut =
            bottle.isSellable === false || bottle.inStock === false;
          const body = (
            <>
              <span className="font-medium">{labels[i]}</span>
              <span className="text-[#6f6152]">
                {soldOut
                  ? t("pdp.otherBottles.soldOut")
                  : hasProductPrice(bottle)
                    ? formatMoney(bottle.price, bottle.currency)
                    : null}
              </span>
            </>
          );
          return (
            <li key={bottle.id}>
              {current ? (
                <span
                  className={`${bottleLink} ${bottleCurrent}`}
                  aria-current="page"
                >
                  {body}
                </span>
              ) : (
                <LocaleLink
                  className={bottleLink}
                  href={`/products/${bottle.slug}`}
                >
                  {body}
                </LocaleLink>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
