"use client";

import { useQuery } from "@tanstack/react-query";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { ShopperPrice } from "@/features/catalog/components/ShopperPrice";
import { catalogKeys, fetchScentGroup } from "../../api/catalog.service";
import { bottleLabels } from "../../utils/scentGroup";

/* Smaller bottle cards, no bold (owner 2026-12-31): 12px text, tighter padding. */

/** Most bottles shown; the group holds at most twelve. */
const MAX_BOTTLES = 8;

const bottleLink =
  "flex min-w-[6rem] flex-col gap-0 rounded-[0.5rem] border border-[var(--line,#d9ccb4)] bg-white px-[0.625rem] py-[0.3125rem] text-caption leading-[1.3] text-[#2a201a] no-underline [overflow-wrap:anywhere] hover:border-copper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper";
const bottleCurrent = "border-[#2a201a] shadow-[inset_0_0_0_1px_#2a201a]";

/**
 * The same fragrance in its other bottles and sizes (UAE-G168), as the brand
 * linked them, the main (largest) bottle first. Each bottle is its own product:
 * choosing one opens its page. Hidden when the product is on its own here or
 * the bottles cannot be told apart.
 */
/** The looks a brand page design may give the row (Sapil v2); the site's own otherwise. */
export type PdpOtherBottlesClasses = {
  root: string;
  title: string;
  list: string;
  link: string;
  current: string;
  note: string;
};

const SITE_CLASSES: PdpOtherBottlesClasses = {
  root: "flex flex-col gap-2",
  title: "m-0 text-label font-normal text-[#2a201a]",
  list: "m-0 flex list-none flex-wrap gap-2 p-0",
  link: bottleLink,
  current: `${bottleLink} ${bottleCurrent}`,
  note: "text-[#6f6152]",
};

export function PdpOtherBottles({
  productId,
  zoneCode,
  classes = SITE_CLASSES,
}: {
  productId: string;
  zoneCode: string;
  classes?: PdpOtherBottlesClasses;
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
    <nav aria-labelledby="pdp-other-bottles" className={classes.root}>
      <p
        id="pdp-other-bottles"
        className={classes.title}
      >
        {t("pdp.otherBottles.title")}
      </p>
      <ul className={classes.list} role="list">
        {bottles.map((bottle, i) => {
          const current = bottle.id === productId;
          const soldOut =
            bottle.isSellable === false || bottle.inStock === false;
          const body = (
            <>
              <span>{labels[i]}</span>
              <span className={classes.note}>
                {soldOut
                  ? t("pdp.otherBottles.soldOut")
                  : <ShopperPrice product={bottle} />}
              </span>
            </>
          );
          return (
            <li key={bottle.id}>
              {current ? (
                <span
                  className={classes.current}
                  aria-current="page"
                >
                  {body}
                </span>
              ) : (
                <LocaleLink
                  className={classes.link}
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
